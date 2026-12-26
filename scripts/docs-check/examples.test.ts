import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkExamples } from './examples.ts';

const PAGE = '# Events\n\nText.\n\n[Save button](../../../examples/save-button/)\n';
const TEST = 'apps/docs/e2e/examples/save-button.test.ts';
const FILES = ['examples/save-button/index.html', 'examples/save-button/save-button.ts', TEST];

const messages = async (page: string, files: string[]) =>
  (await checkExamples(new Map([['docs/site/start/events.md', page]]), files)).map(
    ({ file, message }) => `${file}: ${message}`,
  );

test('an example with its markup, script and test, on a page, has no problem', async () => {
  assert.deepEqual(await messages(PAGE, FILES), []);
  assert.deepEqual(await messages(PAGE, [...FILES, 'examples/save-button/save-button.css']), []);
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

test('an example has no other files, because the page would not show them', async () => {
  for (const other of ['helper.ts', 'parts/save-button.ts']) {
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
  assert.equal((await checkExamples(docs, FILES)).length, 1);
});
