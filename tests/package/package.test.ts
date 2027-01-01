import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { type Browser, chromium } from '@playwright/test';
import { build } from 'rolldown';
import { checkSize } from '../../scripts/size-check/rules.ts';
import { createOutside, type Outside, type Result, run, runTool, serve } from './outside.ts';

const PACKAGES = ['swarupa', 'swarupa-testing', 'swarupa-lint'];
const USE_DEFINE = /Make a component with define\(\) from swarupa, not with a class/;
const SELECTORS = /"\.missing" has [^\n]*, which is not in card\.astro/;
const NEEDS_SCOPE = /Call effect\(\) before the first await/;

/** The first release of the oldest version that the documentation names. */
const OLDEST_TYPESCRIPT = '5.4.2';

let outside: Outside;
before(() => {
  outside = createOutside(PACKAGES);
});
after(() => outside?.remove());

const readInstalled = (name: string, file: string) =>
  readFileSync(join(outside.root, 'node_modules', name, file), 'utf8');

/** The code of all modules of `swarupa`, without the minified file. */
const readModules = () =>
  readdirSync(join(outside.root, 'node_modules', 'swarupa', 'dist'))
    .filter((file) => file.endsWith('.js') && file !== 'swarupa.min.js')
    .map((file) => readInstalled('swarupa', `dist/${file}`))
    .join('\n');

const readManifest = (name: string) => JSON.parse(readInstalled(name, 'package.json'));

describe('the packed files', () => {
  for (const name of PACKAGES) {
    test(`${name} has JavaScript and types, and no source`, () => {
      const { output } = run(outside.root, 'tar', ['-tzf', outside.packed[name] ?? '']);
      const files = output.trim().split('\n');
      for (const file of ['dist/index.js', 'dist/index.d.ts', 'LICENSE', 'README.md']) {
        assert.ok(files.includes(`package/${file}`), `${file} is missing`);
      }
      assert.deepEqual(
        files.filter((file) => file.startsWith('package/src/')),
        [],
      );
    });

    test(`publint finds no problem in ${name}`, () => {
      const { ok, output } = runTool('publint', ['--strict', outside.packed[name] ?? '']);
      assert.ok(ok, output);
    });

    test(`attw finds no problem in ${name}`, () => {
      const { ok, output } = runTool('attw', ['--profile', 'esm-only', outside.packed[name] ?? '']);
      assert.ok(ok, output);
    });
  }

  test('the minified file is small and hard to read', () => {
    const code = readInstalled('swarupa', 'dist/swarupa.min.js');
    assert.equal(code.trim().split('\n').length, 1);
    // Without the code in the message, because it is one very long line.
    assert.ok(!code.includes('/*'), 'the minified file has a comment');
    // The readable modules prove that these internal names exist.
    const readable = readModules();
    for (const name of ['runWith', 'undoWork', 'createScope']) {
      assert.ok(readable.includes(name), `${name} has a new name`);
      assert.ok(!code.includes(name), `${name} is in the minified file`);
    }
    const { ok, message } = checkSize(gzipSync(code).length);
    assert.ok(ok, message);
  });

  test('a bundler removes the functions that a page does not use', async () => {
    const entry = join(outside.root, 'only-on.js');
    writeFileSync(entry, "export { on } from 'swarupa';\n");
    const { output } = await build({ input: entry, write: false });
    assert.ok(output[0].code.includes('addEventListener'));
    const all = readModules();
    // The full code proves that define(), signal(), onVisible() and readVisible(), readAttr(),
    // bindInput(), readOnEvent(), savedSignal() and getAbortSignal() have these texts.
    for (const text of [
      'customElements',
      'Endless loop',
      'IntersectionObserver',
      'MutationObserver',
      'getRootNode',
      'function readOnEvent',
      'localStorage',
      'AbortController',
    ]) {
      assert.ok(all.includes(text), `${text} is gone`);
      assert.ok(!output[0].code.includes(text), `${text} is in a page that uses only on()`);
    }
  });

  test('a page with define() does not get the code of readFromParent()', async () => {
    const entry = join(outside.root, 'only-define.js');
    writeFileSync(entry, "export { define } from 'swarupa';\n");
    const { output } = await build({ input: entry, write: false });
    assert.ok(output[0].code.includes('customElements'));
    const all = readModules();
    // shareWithChildren() has the first text, and readFromParent() has the second one.
    for (const text of ['} shares $', 'parentElement']) {
      assert.ok(all.includes(text), `${text} is gone`);
      assert.ok(!output[0].code.includes(text), `${text} is in a page that uses only define()`);
    }
  });

  test('a page does not get the functions that only another page uses', async () => {
    const pages: Record<string, string> = {
      'page-small': "export { define, on } from 'swarupa';\n",
      'page-large': "export { bindInput, define, each, signal } from 'swarupa';\n",
    };
    for (const [name, code] of Object.entries(pages)) {
      writeFileSync(join(outside.root, `${name}.js`), code);
    }
    const input = Object.keys(pages).map((name) => join(outside.root, `${name}.js`));
    const { output } = await build({ input, write: false });
    const chunks = new Map(
      output.flatMap((file) => (file.type === 'chunk' ? [[file.fileName, file]] : [])),
    );
    /** The code of a file and of each file that it imports. */
    const codeOf = (fileName: string, seen = new Set<string>()): string => {
      const chunk = chunks.get(fileName);
      if (!chunk || seen.has(fileName)) return '';
      seen.add(fileName);
      return [chunk.code, ...chunk.imports.map((name) => codeOf(name, seen))].join('\n');
    };
    const small = codeOf('page-small.js');
    const large = codeOf('page-large.js');
    assert.ok(small.includes('customElements'));
    // A signal, each() and bindInput() have these texts.
    for (const text of ['nextReader', 'moveBefore', 'getRootNode']) {
      assert.ok(large.includes(text), `${text} is gone`);
      assert.ok(!small.includes(text), `${text} is in the page that does not use it`);
    }
    // bindGroup() has this text. It shares code with bindInput().
    assert.ok(readModules().includes('[type=radio]'));
    assert.ok(!large.includes('[type=radio]'), 'bindGroup() is in a page that does not use it');
  });

  test('a project can import only the main entry of swarupa', () => {
    assert.ok(existsSync(join(outside.root, 'node_modules/swarupa/dist/scope.js')));
    const args = ['--input-type=module', '--eval', "import 'swarupa/dist/scope.js';"];
    const { ok, output } = run(outside.root, process.execPath, args);
    assert.equal(ok, false);
    assert.match(output, /ERR_PACKAGE_PATH_NOT_EXPORTED/);
  });

  test('both CDN fields point to the minified file', () => {
    const { jsdelivr, unpkg } = readManifest('swarupa');
    assert.deepEqual([unpkg, jsdelivr], ['./dist/swarupa.min.js', './dist/swarupa.min.js']);
  });
});

test('all packages have the same version', () => {
  const versions = PACKAGES.map((name) => readManifest(name).version);
  assert.deepEqual(versions, Array(PACKAGES.length).fill(readManifest('swarupa').version));
});

describe('the component in a browser', () => {
  let browser: Browser;
  let site: Awaited<ReturnType<typeof serve>>;
  before(async () => {
    browser = await chromium.launch();
    site = await serve(outside.root);
  });
  after(async () => {
    await browser?.close();
    site?.server.close();
  });

  /** Open the panel and close it. The click handler measures the panel after `flush()`. */
  async function usePanel(path: string) {
    const page = await browser.newPage();
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await page.goto(`${site.url}${path}`);
    const button = page.getByRole('button', { name: 'Details' });
    const height = page.getByRole('status');
    await height
      .getByText('0 px', { exact: true })
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    assert.deepEqual(problems, []);

    await button.click();
    assert.equal(await height.textContent(), '120 px');
    assert.equal(await button.getAttribute('aria-expanded'), 'true');
    assert.ok(await page.getByText('The panel').isVisible());

    await button.click();
    assert.equal(await height.textContent(), '0 px');
    assert.ok(await page.getByText('The panel').isHidden());
    assert.deepEqual(problems, []);
    await page.close();
  }

  test('works after a build with Vite', async () => {
    const { ok, output } = run(outside.root, 'pnpm', ['build']);
    assert.ok(ok, output);
    await usePanel('/dist/index.html');
  });

  test('works in a plain HTML page with the minified file', () => usePanel('/plain.html'));
});

describe('the types', () => {
  const compilers: Record<string, () => Result> = {
    'the newest TypeScript': () => run(outside.root, 'pnpm', ['typecheck']),
    [`TypeScript ${OLDEST_TYPESCRIPT}`]: () =>
      run(outside.root, process.execPath, ['node_modules/typescript-oldest/bin/tsc']),
  };
  before(() => outside.install(`typescript-oldest@npm:typescript@${OLDEST_TYPESCRIPT}`));

  for (const [name, check] of Object.entries(compilers)) {
    test(`a correct component passes the typecheck with ${name}`, () => {
      const { ok, output } = check();
      assert.ok(ok, output);
    });

    test(`an incorrect type is an error with ${name}`, () => {
      const file = join(outside.root, 'src', 'incorrect.ts');
      writeFileSync(file, "import { signal } from 'swarupa';\nsignal(1).value = 'one';\n");
      const { ok, output } = check();
      rmSync(file);
      assert.equal(ok, false);
      assert.match(output, /incorrect\.ts.*error TS2322/);
    });
  }
});

describe('the packed swarupa-lint', () => {
  const script = (selector: string) =>
    `import { define } from 'swarupa';\ndefine('my-card', ({ get }) => {\n  get('${selector}').focus();\n});\n`;
  const component = '<my-card><button>Save</button></my-card>\n';
  const rules = {
    'swarupa/use-define': 'error',
    'swarupa/needs-scope': 'error',
    'swarupa/selectors': ['error', { markup: '{dir}/{name}.astro' }],
  };
  const files: Record<string, string> = {
    'correct/card.client.js': script('button'),
    'correct/card.astro': component,
    'selector/card.client.js': script('.missing'),
    'selector/card.astro': component,
    'class/card.client.js': 'export class Card extends HTMLElement {}\n',
    'class/card.astro': component,
    'scope/card.client.js':
      "import { define, effect } from 'swarupa';\ndefine('my-card', async () => {\n  await fetch('/card');\n  effect(() => {});\n});\n",
    'scope/card.astro': component,
    'eslint.config.js': `import swarupa from 'swarupa-lint';\nexport default [{ files: ['**/*.client.js'], plugins: { swarupa }, rules: ${JSON.stringify(rules)} }];\n`,
    '.oxlintrc.json': JSON.stringify({
      jsPlugins: ['swarupa-lint'],
      categories: { correctness: 'off' },
      overrides: [{ files: ['**/*.client.js'], rules }],
    }),
    'biome.json': JSON.stringify({
      linter: { rules: { preset: 'none' } },
      plugins: ['swarupa-lint/useDefine'],
    }),
  };
  const settings = {
    'swarupa-lint': {
      selectors: [{ scripts: '**/*.client.js', markup: '{dir}/{name}.astro' }],
      'needs-scope': '**/*.client.js',
    },
  };

  before(() => {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(join(outside.root, 'lint', file, '..'), { recursive: true });
      writeFileSync(join(outside.root, 'lint', file), content);
    }
    for (const folder of ['correct', 'selector', 'class', 'scope']) {
      const content = JSON.stringify({ type: 'module', ...settings });
      writeFileSync(join(outside.root, 'lint', folder, 'package.json'), content);
    }
  });

  const linters: Record<string, (folder: string) => ReturnType<typeof run>> = {
    ESLint: (folder) => outside.runBin('eslint', [folder], 'lint'),
    Oxlint: (folder) => outside.runBin('oxlint', [folder], 'lint'),
    Biome: (folder) => outside.runBin('biome', ['lint', folder], 'lint'),
    'the command': (folder) => outside.runBin('swarupa-lint', [], join('lint', folder)),
  };
  const incorrect = [
    { name: 'ESLint', folder: 'class', message: USE_DEFINE },
    { name: 'ESLint', folder: 'selector', message: SELECTORS },
    { name: 'ESLint', folder: 'scope', message: NEEDS_SCOPE },
    { name: 'Oxlint', folder: 'class', message: USE_DEFINE },
    { name: 'Oxlint', folder: 'selector', message: SELECTORS },
    { name: 'Oxlint', folder: 'scope', message: NEEDS_SCOPE },
    { name: 'Biome', folder: 'class', message: USE_DEFINE },
    { name: 'the command', folder: 'selector', message: SELECTORS },
    { name: 'the command', folder: 'scope', message: NEEDS_SCOPE },
  ];

  for (const [name, lint] of Object.entries(linters)) {
    test(`${name} accepts a correct component`, () => {
      const { ok, output } = lint('correct');
      assert.ok(ok, output);
    });
  }
  for (const { name, folder, message } of incorrect) {
    test(`${name} rejects an incorrect component: ${folder}`, () => {
      const result = linters[name]?.(folder);
      assert.equal(result?.ok, false);
      assert.match(result?.output.replace(/\s+/g, ' ') ?? '', message);
    });
  }
});

// After the typecheck, because the first tests here show that the project does not have happy-dom yet.
describe('the packed swarupa-testing', () => {
  test('swarupa is a peer dependency, and its code is not in the build', () => {
    const { dependencies, peerDependencies, version } = readManifest('swarupa-testing');
    assert.equal(dependencies, undefined);
    assert.equal(peerDependencies.swarupa, `^${version}`);
    const code = readInstalled('swarupa-testing', 'dist/index.js');
    assert.match(code, /import \{ flush \} from "swarupa"/);
    assert.ok(readModules().includes('customElements'));
    assert.ok(!code.includes('customElements'), 'the code of swarupa is in the build');
  });

  describe('without happy-dom', () => {
    before(() => {
      const folder = join(outside.root, 'node_modules', '@happy-dom');
      assert.equal(existsSync(folder), false, 'the project has happy-dom');
    });

    test('Node loads the main entry', () => {
      const args = ['--input-type=module', '--eval', "import 'swarupa-testing';"];
      const { ok, output } = run(outside.root, process.execPath, args);
      assert.ok(ok, output);
    });

    test('mount, json and cleanup work in a browser', async () => {
      const input = join(outside.root, 'src', 'mounted-panel.ts');
      const { output } = await build({ input, write: false });
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage();
        await page.addScriptTag({ type: 'module', content: output[0].code });
        const results = await page.evaluate(() => (globalThis as { results?: unknown }).results);
        assert.deepEqual(results, [true, 'false', { height: 120 }, 'true', false, 'true']);
      } finally {
        await browser.close();
      }
    });
  });

  test('the tests of a project pass in Node with a setup file', () => {
    const install = (name: string) =>
      outside.install(`${name}@${readManifest('swarupa-testing').devDependencies[name]}`);
    const runTests = (files: string[]) =>
      run(outside.root, process.execPath, ['--import', './setup-tests.js', '--test', ...files]);

    install('@happy-dom/global-registrator');
    const withoutFields = runTests(['test/info-panel.test.js']);
    assert.ok(withoutFields.ok, withoutFields.output);
    assert.match(withoutFields.output, /pass 2\n/);

    install('element-internals-polyfill');
    const all = runTests([]);
    assert.ok(all.ok, all.output);
    assert.match(all.output, /pass 3\n/);
  });
});
