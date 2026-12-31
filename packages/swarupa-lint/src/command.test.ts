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

const LATE =
  "import { define, effect } from 'swarupa';\ndefine('my-card', async () => {\n  await ready();\n  effect(run);\n});";

test('the field "needs-scope" checks its scripts, also without "selectors"', () => {
  const files = { 'src/card.ts': LATE, 'src/list.ts': SCRIPT, 'src/card.test.ts': LATE };
  const { status, stderr } = check(files, {
    'needs-scope': ['src/**/*.ts', '!src/**/*.test.ts'],
  });
  assert.equal(status, 1);
  assert.match(stderr, /^src\/card\.ts:4: Call effect\(\) before the first await\. .+\n$/);
});

test('a name in a type does not hide a function of swarupa', () => {
  const script = `import { define, effect } from 'swarupa';
define('my-card', () => {
  const load = async ({ stop }: { stop: ReturnType<typeof effect>; effect: Item }) => {
    await ready();
    effect(run as () => void);
  };
});`;
  const { stderr } = check({ 'src/card.ts': script }, { 'needs-scope': 'src/*.ts' });
  assert.match(stderr, /^src\/card\.ts:5: Call effect\(\) .+\n$/);
});

test('the command checks only the rules that have a field', () => {
  const files = { 'src/card.client.ts': LATE, 'src/card.client.astro': '' };
  assert.deepEqual(check({ ...files, 'src/card.astro': '<p></p>' }, { selectors: [pair] }), {
    status: 0,
    stdout: '✓ The selectors of 1 scripts are in the markup\n',
    stderr: '',
  });
});

test('the command shows the result of each rule, and all errors together', () => {
  const field = { selectors: [pair], 'needs-scope': 'src/**/*.ts' };
  const correct = check({ 'src/card.ts': SCRIPT, 'src/card.astro': '<p></p>' }, field);
  assert.deepEqual(correct, {
    status: 0,
    stdout:
      '✓ The selectors of 1 scripts are in the markup\n✓ The calls of 1 scripts have the scope that they need\n',
    stderr: '',
  });
  const files = { 'src/card.ts': LATE, 'src/list.ts': SCRIPT };
  const markup = { 'src/card.astro': '<p></p>', 'src/list.astro': '<b></b>' };
  const { status, stderr } = check({ ...files, ...markup }, field);
  assert.equal(status, 1);
  assert.match(stderr, /^src\/list\.ts:3: "p" .+\nsrc\/card\.ts:4: Call effect\(\) .+\n$/);
});

test('the errors of a script are in the sequence of its lines', () => {
  const script = `import { define, effect, on } from 'swarupa';
define('my-card', ({ host }) => {
  on(host, 'click', () => { effect(run); });
  const load = async () => { await ready(); effect(run); };
});`;
  const { stderr } = check({ 'src/card.ts': script }, { 'needs-scope': 'src/*.ts' });
  assert.match(stderr, /^src\/card\.ts:3: .+\nsrc\/card\.ts:4: .+\n$/);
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
    { 'needs-scope': [] },
    { 'needs-scope': '' },
    { 'needs-scope': '!src/a.ts' },
    { 'needs-scope': 'src/*.ts', selectors: [] },
    { 'needs-scope': [1], selectors: [pair] },
  ];
  for (const field of fields) {
    const { status, stderr } = check({}, field);
    assert.equal(status, 1);
    assert.match(
      stderr,
      /^package\.json needs "swarupa-lint": \{ "selectors": \[\{ "scripts": .+"needs-scope": /,
    );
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
  const { status, stderr } = check(files, { selectors: [pair], 'needs-scope': 'src/*.ts' });
  assert.equal(status, 1);
  assert.match(
    stderr,
    /^src\/card\.ts:1: .+\nsrc\/list\.ts:1: list\.astro has a syntax error: .+\n$/,
  );
});
