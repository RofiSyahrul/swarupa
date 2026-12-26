import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createProject, removeProject, runCommand } from './testing/project.ts';

const SCRIPT =
  "import { define } from 'swarupa';\ndefine('my-card', ({ get }: SetupContext) => {\n  get('p');\n});";
const pair = { scripts: 'src/**/*.ts', markup: '{dir}/{name}.astro' };

/** Run the command in a project with these files and this field in `package.json`. */
function check(files: Record<string, string>, field: unknown) {
  const root = createProject({
    ...files,
    'package.json': JSON.stringify({ type: 'module', 'swarupa-lint': field }),
  });
  try {
    const { status, stdout, stderr } = runCommand(root);
    return { status, stdout, stderr };
  } finally {
    removeProject(root);
  }
}

test('the command ends without an error when all selectors are correct', () => {
  const files = {
    'src/card.client.ts': SCRIPT,
    'src/card.astro': '<p></p>',
    'src/list.ts': SCRIPT,
    'src/list.astro': '<p></p>',
  };
  assert.deepEqual(check(files, { selectors: [pair] }), {
    status: 0,
    stdout: '✓ The selectors of 2 scripts are in the markup\n',
    stderr: '',
  });
});

test('an error has the path and the line, and gives exit code 1', () => {
  const files = { 'src/card.client.ts': SCRIPT, 'src/card.astro': '<b></b>' };
  const { status, stderr } = check(files, { selectors: [pair] });
  assert.equal(status, 1);
  assert.equal(
    stderr,
    'src/card.client.ts:3: "p" has <p>, which is not in card.astro or the .astro files that it imports.\n',
  );
});

test('each pair has its own scripts and markup, and "!" leaves out scripts', () => {
  const files = {
    'src/card.ts': SCRIPT,
    'src/card.test.ts': "get('.gone');",
    'src/card.astro': '<p></p>',
    'examples/save/script.js': SCRIPT.replace(': SetupContext', ''),
    'examples/save/index.html': '<p></p>',
  };
  const selectors = [
    { ...pair, scripts: ['src/**/*.ts', '!src/**/*.test.ts'] },
    { scripts: 'examples/*/script.js', markup: '{dir}/index.html' },
  ];
  const { status, stdout, stderr } = check(files, { selectors });
  assert.equal(stderr, '');
  assert.match(stdout, /2 scripts/);
  assert.equal(status, 0);
});

test('a pattern that finds no script is an error, also when another pair is correct', () => {
  const files = { 'src/card.ts': SCRIPT, 'src/card.astro': '<p></p>' };
  const selectors = [pair, { ...pair, scripts: 'scr/**/*.ts' }];
  const { status, stderr } = check(files, { selectors });
  assert.equal(status, 1);
  assert.equal(stderr, 'The pattern "scr/**/*.ts" finds no script\n');
});

test('the command does not check node_modules', () => {
  const files = { 'node_modules/other/card.ts': SCRIPT };
  const { status, stderr } = check(files, { selectors: [{ ...pair, scripts: '**/*.ts' }] });
  assert.equal(status, 1);
  assert.match(stderr, /finds no script/);
});

test('incorrect settings are an error that shows the correct form', () => {
  const onlyNot = { selectors: [{ ...pair, scripts: ['!src/a.ts'] }] };
  const fields = [
    undefined,
    {},
    { selectors: [] },
    { selectors: [{ scripts: 'a' }] },
    'a',
    onlyNot,
  ];
  for (const field of fields) {
    const { status, stderr } = check({}, field);
    assert.equal(status, 1);
    assert.match(stderr, /^package\.json needs "swarupa-lint": \{ "selectors": \[\{ "scripts": /);
  }
});

test('markup that is not .astro or .html is an error', () => {
  const files = { 'src/card.ts': SCRIPT, 'src/card.vue': '<p></p>' };
  const { status, stderr } = check(files, {
    selectors: [{ ...pair, markup: '{dir}/{name}.vue' }],
  });
  assert.equal(status, 1);
  assert.equal(
    stderr,
    'src/card.ts:1: This rule reads only .astro and .html markup, not card.vue\n',
  );
});

test('a script or markup with a syntax error is an error', () => {
  const files = {
    'src/card.ts': 'const = 1;',
    'src/card.astro': '<p></p>',
    'src/list.ts': SCRIPT,
    'src/list.astro': '<p><b></p>',
  };
  const { status, stderr } = check(files, { selectors: [pair] });
  assert.equal(status, 1);
  assert.match(
    stderr,
    /^src\/card\.ts:1: .+\nsrc\/list\.ts:1: list\.astro has a syntax error: .+\n$/,
  );
});
