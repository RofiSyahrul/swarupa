import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  createProject,
  type Found,
  removeProject,
  runCommand,
  runEslint,
  runOxlint,
} from './testing/project.ts';

interface Case {
  /** The code in the setup. Its first line is line 3 of the script. */
  setup?: string;
  /** The full script, in place of `setup`. */
  script?: string;
  markup: string;
  /** Other files, by their path from the folder of the script. */
  others?: Record<string, string>;
  /** The line and the message of each error. */
  errors: string[];
}

const noMatch = (selector: string, name: string) =>
  `"${selector}" has ${name}, which is not in word-goal.astro or the .astro files that it imports.`;

const cases: Record<string, Case> = {
  'accepts tags, classes, attributes and ids that are in the markup': {
    setup: `get('button');
      query('.bar > .now');
      queryAll('#goal [data-word="one.two"]');
      delegate(host, 'click', 'a[href]:not(.old)', open);`,
    markup: `<div id="goal" class="bar"><i class="now old"></i><button data-word="a" />
      <a href={url}>Open</a></div>`,
    errors: [],
  },
  'reports each name that is not in the markup': {
    setup: `get('.gone');
      query('ul');
      queryAll('[data-gone]');
      delegate(host, 'click', '#gone', open);`,
    markup: '<p class="bar"></p>',
    errors: [
      `3: ${noMatch('.gone', '.gone')}`,
      `4: ${noMatch('ul', '<ul>')}`,
      `5: ${noMatch('[data-gone]', '[data-gone]')}`,
      `6: ${noMatch('#gone', '#gone')}`,
    ],
  },
  'ignores the dynamic parts of a template literal, and checks the other names': {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: this is the code of a script.
    setup: 'get(`[data-tile="${name}"] small`); get(`.row-${name} .gone`); get(`[data-${kind}]`);',
    markup: '<div data-tile={tile}><small></small></div>',
    errors: [`3: ${noMatch('.row-… .gone', '.gone')}`],
  },
  'a selector that is not a text in the call is an error': {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: this is the code of a script.
    setup: 'get(selector);\nget(`${selector}`);',
    markup: '<p></p>',
    errors: [3, 4].map(
      (line) =>
        `${line}: Write the selector of get() as a text in the call, so that this rule can read it.`,
    ),
  },
  'reads the imported .astro files at any depth, also through "imports" in package.json': {
    setup: "get('small.unit'); get('.other');",
    markup: "---\nimport Tile from '#parts/tile.astro';\n---\n<Tile />",
    others: {
      'package.json': '{ "type": "module", "imports": { "#parts/*": "./parts/*" } }',
      'parts/tile.astro': "---\nimport Unit from './deep/unit.astro';\n---\n<Unit />",
      'parts/deep/unit.astro': '<small class="unit"></small>',
      'parts/other.astro': '<b class="other"></b>',
    },
    errors: [`3: ${noMatch('.other', '.other')}`],
  },
  'an import that it cannot find is an error': {
    setup: "get('p');",
    markup: "---\nimport Tile from '@/tile.astro';\n---\n<Tile /><p></p>",
    errors: [
      '1: word-goal.astro imports "@/tile.astro", which this rule cannot find. Use a relative path, or "imports" in package.json.',
    ],
  },
  'two .astro files can import each other': {
    setup: "get('b');",
    markup: "---\nimport Tile from './tile.astro';\n---\n<Tile />",
    others: { 'tile.astro': "---\nimport Goal from './word-goal.astro';\n---\n<b><Goal /></b>" },
    errors: [],
  },
  'reads class and class:list with strings and conditions': {
    setup: "get('.row.done.is-new.wide.narrow.card');",
    markup: `<p class:list={['row', { done: row?.done, 'is-new': isNew }, wide ? 'wide' : 'narrow']}
      class={\`card \${tone}\`}></p>`,
    errors: [],
  },
  'ignores names in styles, scripts, comments and the frontmatter': {
    setup: "get('.gone');",
    markup: `---
const html = '<i class="gone">';
---
{/* <i class="gone"> */}<!-- <i class="gone"> --><p></p>
<script>'<i class="gone">'</script><style>.gone { color: red }</style>`,
    errors: [`3: ${noMatch('.gone', '.gone')}`],
  },
  'an attribute must be on an HTML element, not in a text or on an Astro component': {
    setup: "get('[open]');\nget('[tile]');\nget('[popover]');",
    markup: `<p title="to open it" data-a={to.open + 1}>Please open the page</p>
      <StatTile tile="test" /><nav popover aria-label="b"></nav>`,
    errors: [`3: ${noMatch('[open]', '[open]')}`, `4: ${noMatch('[tile]', '[tile]')}`],
  },
  'reads short attributes, ids in an expression and the class of an Astro component': {
    setup: "get('a[href]#goal .icon');",
    markup: `<a {href} id={'goal'}></a><Icon class="icon" />`,
    errors: [],
  },
  'reads the markup in an expression, and after a script with an arrow function': {
    setup: "get('.list li.row'); get('style-picker.pick');",
    markup: `<script type="application/json" set:html={JSON.stringify(a.map((b) => b.c))} />
      <ul class="list">{items.map((i) => (i > 1 && <li class="row">{i}</li>))}</ul>
      <style-picker class="pick"></style-picker>`,
    errors: [],
  },
  'ignores the arguments of :nth-child(), :lang() and :dir(), and reads those of :is()': {
    setup: "get('li:nth-child(2n + 1):lang(en):dir(rtl)');\nget('li:is(.gone, li)');",
    markup: '<ul><li></li></ul>',
    errors: [`4: ${noMatch('li:is(.gone, li)', '.gone')}`],
  },
  'reads names that start with "-", and the part of a name before an escape': {
    setup: "get('.-mt-2.md\\\\:flex.w-1\\\\.5xl'); get('.--gone');",
    markup: '<p class="-mt-2 md:flex w-1.5xl"></p>',
    errors: [`3: ${noMatch('.--gone', '.--gone')}`],
  },
  'checks the functions of a row, and not a get() of another object': {
    script: `import { define, each } from 'swarupa';
define('word-goal', (goal) => {
  each(goal.get('ul'), items, key, (li, item) => {
    li.get('.gone');
  });
  store.get(key);
  new Map().get('.other');
});`,
    markup: '<ul></ul>',
    errors: [`4: ${noMatch('.gone', '.gone')}`],
  },
  'checks a setup that has a name': {
    script: `import { define, each } from 'swarupa';
define('word-goal', show);
function show(goal) {
  goal.get('.gone');
  each(goal.get('p'), items, key, setupRow);
}
const setupRow = ({ query }) => {
  query('.lost');
};`,
    markup: '<p></p>',
    errors: [`4: ${noMatch('.gone', '.gone')}`, `8: ${noMatch('.lost', '.lost')}`],
  },
  'follows other names for the functions': {
    script: `import { define, delegate as listen } from 'swarupa';
define('word-goal', (context) => {
  const { get: find } = context;
  find('.gone');
  listen(document, 'click', '.lost', open);
});`,
    markup: '<p></p>',
    errors: [`4: ${noMatch('.gone', '.gone')}`, `5: ${noMatch('.lost', '.lost')}`],
  },
  'ignores functions with the same names from other code': {
    script: `import { delegate, get } from 'other-library';
get('.gone');
delegate(document, 'click', '.gone', open);
function load({ get }) {
  return get(url);
}
define('word-goal', (goal) => {
  const { get } = store;
  get(key);
  items.map((goal) => goal.get(key));
});`,
    markup: '<p></p>',
    errors: [],
  },
  'a missing markup file is an error': {
    script: '\nconst nothing = 1;',
    markup: '',
    errors: ['1: The markup of this script is missing: word-goal.astro'],
  },
};

const notInHtml = (selector: string, name: string) =>
  `"${selector}" has ${name}, which is not in word-goal.html.`;

/** The markup is `word-goal.html`. */
const htmlCases: Record<string, Case> = {
  'reports each name that is not in the markup': {
    setup: `get('#goal.bar.now [data-word="a > b"]');
      get('.gone');
      query('ul');
      queryAll('[data-gone]');
      delegate(host, 'click', '#gone', open);`,
    markup: `<div id=goal class="bar
      now"><input title="a > b" data-word='a > b'></div>`,
    errors: [
      `4: ${notInHtml('.gone', '.gone')}`,
      `5: ${notInHtml('ul', '<ul>')}`,
      `6: ${notInHtml('[data-gone]', '[data-gone]')}`,
      `7: ${notInHtml('#gone', '#gone')}`,
    ],
  },
  'reads the content of a <template>, and a file that starts with a table row': {
    setup: "get('tr.head'); get('template li.row'); get('tr.gone');",
    markup: '<tr class="head"></tr><template><li class="row"></li></template>',
    errors: [`3: ${notInHtml('tr.gone', '.gone')}`],
  },
  'ignores names in comments, scripts, styles and texts': {
    setup: "get('i'); get('p');",
    markup: `<!-- <i> --><script>'<i>'</script><style>i {}</style><textarea><i></textarea>
      <p>{ items.map((i) => </p>`,
    errors: [`3: ${notInHtml('i', '<i>')}`],
  },
  'reads a full page, but not the elements that only the browser adds': {
    setup: "delegate(document, 'click', 'html.dark main', open); get('body');",
    markup: '<!doctype html><html class="dark"><main></main></html>',
    errors: [`3: ${notInHtml('body', '<body>')}`],
  },
  'a custom element or a comment with the name of a page tag does not make a page': {
    setup: "get('tr.r td head-line');",
    markup: '<!-- goes in <body> --><tr class="r"><td><head-line></head-line></td></tr>',
    errors: [],
  },
  'reads the names of SVG': {
    setup: "get('svg[viewBox] linearGradient [xlink:href]');",
    markup: '<svg viewBox="0 0 1 1"><linearGradient><a xlink:href="#a"></a></linearGradient></svg>',
    errors: [],
  },
  'a missing markup file is an error': {
    script: '\nconst nothing = 1;',
    markup: '',
    errors: ['1: The markup of this script is missing: word-goal.html'],
  },
};

const COMMAND_LINE = /^(.+?):(\d+): (.+)$/;

/** Each case has its own folder in one project, because a linter needs some time to start. */
function testCases(extension: string, all: Record<string, Case>) {
  const folders = Object.keys(all).map((name, index) => [`case-${index}`, name] as const);
  const project = Object.fromEntries(
    folders.flatMap(([folder, name]) => {
      const { setup, script, markup, others = {} } = all[name] as Case;
      const code = `import { define, delegate } from 'swarupa';
define('word-goal', ({ host, get, query, queryAll }) => {
${setup}
});`;
      const files = {
        'word-goal.client.js': script ?? code,
        ...(markup && { [`word-goal${extension}`]: markup }),
        ...others,
      };
      return Object.entries(files).map(([file, content]) => [`${folder}/${file}`, content]);
    }),
  );

  const markup = `{dir}/{name}${extension}`;
  const root = createProject({
    ...project,
    'package.json': JSON.stringify({
      type: 'module',
      'swarupa-lint': { selectors: [{ scripts: '**/*.client.js', markup }] },
    }),
  });
  after(() => removeProject(root));

  const rules = { 'swarupa/selectors': ['error', { markup }] };
  const linters: Record<string, () => Found[] | Promise<Found[]>> = {
    ESLint: () => runEslint(root, rules),
    Oxlint: () => runOxlint(root, rules),
    'the command': () =>
      runCommand(root)
        .stderr.split('\n')
        .flatMap((text) => {
          const [, file = '', line, message = ''] = COMMAND_LINE.exec(text) ?? [];
          return file ? [{ file, line: Number(line), message }] : [];
        }),
  };

  for (const [linter, lint] of Object.entries(linters)) {
    let found: Found[] = [];
    before(async () => {
      found = await lint();
    });
    for (const [folder, name] of folders) {
      test(`selectors with ${extension} in ${linter}: ${name}`, () => {
        const errors = found
          .filter(({ file }) => file.startsWith(`${folder}/`))
          .sort((a, b) => a.line - b.line)
          .map(({ line, message }) => `${line}: ${message}`);
        assert.deepEqual(errors, all[name]?.errors);
      });
    }
  }
}

testCases('.astro', cases);
testCases('.html', htmlCases);

test('a config without the option "markup" is an error', async () => {
  const root = createProject({ 'card.js': '' });
  after(() => removeProject(root));
  const withoutMarkup = { 'swarupa/selectors': 'error' };
  await assert.rejects(async () => runEslint(root, withoutMarkup), /needs the option/);
  const oxlint = runOxlint(root, withoutMarkup);
  assert.ok(oxlint.length > 0);
  assert.ok(oxlint.every(({ message }) => message.includes('needs the option')));
});
