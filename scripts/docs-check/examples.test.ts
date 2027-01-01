import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkExamples } from './examples.ts';

const PAGE = '# Events\n\nText.\n\n[Save button](../../../examples/save-button/)\n';
const TEST = 'apps/docs/e2e/examples/save-button.test.ts';
const HTML = 'examples/save-button/index.html';
const FILES = [HTML, 'examples/save-button/save-button.ts', TEST];
const CSS = 'examples/save-button/save-button.css';
const LOAD_SCRIPT = '<script type="module" src="./save-button.ts"></script>\n';
const LOAD_CSS = '<link rel="stylesheet" href="./save-button.css" />\n';
const MARKUP = '\n<save-button></save-button>\n';

/** Without `html`, the markup loads the files that are there. */
const messages = async (page: string, files: string[], html?: string, demos: string[] = []) => {
  const correct = `${files.includes(CSS) ? LOAD_CSS : ''}${LOAD_SCRIPT}${MARKUP}`;
  const texts = files.map((file) => [file, file === HTML ? (html ?? correct) : ''] as const);
  const docs = new Map([['docs/site/start/events.md', page]]);
  return (await checkExamples(docs, new Map(texts), demos)).map(
    ({ file, message }) => `${file}: ${message}`,
  );
};

test('an example with its markup, script and test, on a page, has no problem', async () => {
  assert.deepEqual(await messages(PAGE, FILES), []);
  assert.deepEqual(await messages(PAGE, [...FILES, CSS]), []);
});

test('the files of the package itself are not an example', async () => {
  assert.deepEqual(await messages(PAGE, [...FILES, 'examples/package.json']), []);
});

test('an example needs its markup, its script and a browser test', async () => {
  for (const missing of FILES) {
    const files = FILES.filter((file) => file !== missing);
    assert.deepEqual(await messages(PAGE, files), [`examples/save-button: ${missing} is missing`]);
  }
});

test('an example can have more scripts, if one of its scripts imports them', async () => {
  const folder = 'examples/save-button';
  const check = async (other: string, code: string) => {
    const files = new Map([
      [HTML, LOAD_SCRIPT + MARKUP],
      [`${folder}/save-button.ts`, code],
      [`${folder}/${other}`, ''],
      [TEST, ''],
    ]);
    const problems = await checkExamples(new Map([['docs/site/start/events.md', PAGE]]), files, []);
    return problems.map(({ file, message }) => `${file}: ${message}`);
  };
  assert.deepEqual(await check('star-row.ts', "import('./star-row.ts');"), []);
  assert.deepEqual(
    await check('save-button.shared.ts', "import { a } from './save-button.shared.ts';"),
    [],
  );
  for (const other of ['star-row.ts', 'save-button.test.ts']) {
    assert.deepEqual(await check(other, ''), [
      `${folder}/${other}: no script of the example imports this file`,
    ]);
  }
});

test('an example has no other files, because the page would not show them', async () => {
  for (const other of ['helper.css', 'parts/save-button.ts']) {
    const [message, ...rest] = await messages(PAGE, [...FILES, `examples/save-button/${other}`]);
    assert.match(message ?? '', new RegExp(`^examples/save-button/${other}: `));
    assert.deepEqual(rest, []);
  }
});

test('a page must show each example, with a link in its own paragraph', async () => {
  const link = '[Save button](../../../examples/save-button/)';
  const problem = ['examples/save-button: no page shows this example'];
  assert.deepEqual(await messages('# Events\n\nText.\n', FILES), problem);
  assert.deepEqual(await messages(`# Events\n\nSee ${link}.\n`, FILES), problem);
  assert.deepEqual(await messages(`# Events\n\nSee\n${link}\n`, FILES), problem);
  assert.deepEqual(await messages(`# Events\n\n\`\`\`md\n\n${link}\n\n\`\`\`\n`, FILES), problem);
  for (const page of [
    PAGE.replace('button/)', 'button)'),
    `# Events\n\n## Example\n${link}\n## End`,
  ]) {
    assert.deepEqual(await messages(page, FILES), []);
  }
});

test('a page shows an example only one time, because its ids are unique', async () => {
  const [message] = await messages(`${PAGE}\n${PAGE}`, FILES);
  assert.equal(message, 'docs/site/start/events.md: shows examples/save-button more than one time');
});

test('a Markdown file outside the site does not show an example', async () => {
  const docs = new Map([['docs/specs/a.md', '[a](../../examples/save-button/)\n']]);
  assert.equal(
    (
      await checkExamples(
        docs,
        new Map([
          ['examples/save-button/index.html', LOAD_SCRIPT + MARKUP],
          ['examples/save-button/save-button.ts', ''],
          [TEST, ''],
        ]),
        [],
      )
    ).length,
    1,
  );
});

test('the markup starts with the tags that load the CSS and the script', async () => {
  const needs = (tags: string) => [`${HTML}: must start with these lines:\n${tags.trimEnd()}`];
  const both = LOAD_CSS + LOAD_SCRIPT;
  assert.deepEqual(await messages(PAGE, FILES, MARKUP), needs(LOAD_SCRIPT));
  assert.deepEqual(await messages(PAGE, FILES, both + MARKUP), needs(LOAD_SCRIPT));
  assert.deepEqual(await messages(PAGE, FILES, MARKUP + LOAD_SCRIPT), needs(LOAD_SCRIPT));
  assert.deepEqual(await messages(PAGE, [...FILES, CSS], LOAD_SCRIPT + MARKUP), needs(both));
  const wrongName = LOAD_SCRIPT.replace('save-button', 'other');
  assert.deepEqual(await messages(PAGE, FILES, wrongName + MARKUP), needs(LOAD_SCRIPT));
});

const ASTRO = ['save-button.astro', 'save-button.client.ts'].map(
  (file) => `examples/save-button/${file}`,
);
const ASTRO_PAGE = '# Events\n\nSee [this](../../../examples/save-button/).\n';

test('an example with an Astro component can have more scripts', async () => {
  const more = ['save-button.shared.ts', 'names.ts'].map((file) => `examples/save-button/${file}`);
  assert.deepEqual(await messages(ASTRO_PAGE, [...ASTRO, TEST, ...more]), []);
  const [missing] = await messages(ASTRO_PAGE, [ASTRO[0] ?? '', TEST]);
  assert.equal(missing, `examples/save-button: ${ASTRO[1]} is missing`);
  const [message] = await messages(ASTRO_PAGE, [...ASTRO, TEST, CSS]);
  assert.match(message ?? '', /^examples\/save-button\/save-button\.css: /);
});

test('a page links to an example with an Astro component, and does not run it', async () => {
  assert.deepEqual(await messages('# Events\n\nText.\n', [...ASTRO, TEST]), [
    'examples/save-button: no page links to this example',
  ]);
  assert.deepEqual(await messages(PAGE, [...ASTRO, TEST]), [
    'docs/site/start/events.md: cannot run examples/save-button, because it is an Astro component. Put the link in a sentence',
  ]);
});

test('an example that a demo runs needs only a link', async () => {
  const demos = ['save-button'];
  assert.deepEqual(await messages(ASTRO_PAGE, FILES, undefined, demos), []);
  assert.deepEqual(await messages('# Events\n\nText.\n', FILES, undefined, demos), [
    'examples/save-button: no page links to this example',
  ]);
  const withoutTest = FILES.filter((file) => file !== TEST);
  assert.deepEqual(await messages(ASTRO_PAGE, withoutTest, undefined, demos), [
    `examples/save-button: ${TEST} is missing`,
  ]);
});

test('a page cannot run an example that a demo runs', async () => {
  assert.deepEqual(await messages(PAGE, FILES, undefined, ['save-button']), [
    'docs/site/start/events.md: cannot run examples/save-button, because a demo runs it. Put the link in a sentence',
  ]);
});
