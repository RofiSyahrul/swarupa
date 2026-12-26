import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkApiPages } from './api-pages.ts';

const PAGE = `---
order: 10
---

# \`bindText()\`

Keeps a text equal to signals.

\`\`\`ts
bindText(element, read)
\`\`\`

## Parameters

- \`element\` is the element.

## Example

[Name](../../../../examples/name-field/)

## Details

- More.
`;

const FILE = 'docs/site/api/page/bind-text.md';

const messages = async (
  files: Record<string, string>,
  functions = ['bindText'],
  withoutPage: string[] = [],
) =>
  (await checkApiPages(new Map(Object.entries(files)), functions, withoutPage)).map(
    ({ message }) => message,
  );

const problemsOf = (page: string) => messages({ [FILE]: page });

test('a complete page has no problem', async () => {
  assert.deepEqual(await problemsOf(PAGE), []);
});

test('each function needs a page with its name', async () => {
  assert.deepEqual(await messages({}), [
    'bindText() has no page docs/site/api/<group>/bind-text.md',
  ]);
});

test('a function in the list needs no page yet', async () => {
  assert.deepEqual(await messages({}, ['bindText'], ['bindText']), []);
});

test('the list has only functions that exist and have no page', async () => {
  const message = 'remove "bindText" from the list of functions without a page';
  assert.deepEqual(await messages({ [FILE]: PAGE }, ['bindText'], ['bindText']), [message]);
  assert.deepEqual(await messages({}, [], ['bindText']), [message]);
});

test('a page without its function is an error', async () => {
  assert.deepEqual(await messages({ [FILE]: PAGE }, []), [
    'swarupa does not export a function for this page',
  ]);
  assert.deepEqual(await messages({ [FILE]: PAGE, 'docs/site/guide/forms.md': '# Forms' }), []);
});

test('an API page is in the folder of a group', async () => {
  for (const file of ['docs/site/api/bind-text.md', 'docs/site/api/page/more/bind-text.md']) {
    assert.deepEqual(await messages({ [file]: PAGE }, ['bindText'], ['bindText']), [
      'an API page must be docs/site/api/<group>/<name>.md',
    ]);
  }
});

test('one function has one page', async () => {
  assert.deepEqual(await messages({ [FILE]: PAGE, 'docs/site/api/signals/bind-text.md': PAGE }), [
    'bindText() also has the page docs/site/api/page/bind-text.md',
  ]);
});

test('the title is the name of the function', async () => {
  assert.deepEqual(await problemsOf(PAGE.replace('# `bindText()`', '# Bind a text')), [
    'the title must be "# `bindText()`"',
  ]);
});

test('a paragraph comes after the title', async () => {
  assert.deepEqual(await problemsOf(PAGE.replace('Keeps a text equal to signals.\n\n', '')), [
    'a paragraph must come after the title',
  ]);
});

test('a code block with the call comes before the sections', async () => {
  const problem = ['a code block with the call bindText(…) must come before the first "##"'];
  assert.deepEqual(await problemsOf(PAGE.replace('bindText(element, read)', 'other(a)')), problem);
  const call = '```ts\nbindText(element, read)\n```\n\n';
  assert.deepEqual(
    await problemsOf(PAGE.replace(call, '').replace('## Details\n\n', `$&${call}`)),
    problem,
  );
});

test('the call can have a type, and one call with parameters is sufficient', async () => {
  const typed = PAGE.replace('bindText(element', 'bindText<Element>(element');
  assert.deepEqual(await problemsOf(typed), []);
  const two = PAGE.replace('bindText(element', 'bindText()\n$&').replace(
    '## Parameters',
    '## Values',
  );
  assert.deepEqual(await problemsOf(two), ['"## Parameters" is missing']);
});

test('a call with parameters needs the section "Parameters"', async () => {
  const page = PAGE.replace('## Parameters', '## Values');
  assert.deepEqual(await problemsOf(page), ['"## Parameters" is missing']);
  assert.deepEqual(await problemsOf(page.replace('bindText(element, read)', 'bindText()')), []);
});

test('the section "Example" has a running example', async () => {
  assert.deepEqual(await problemsOf(PAGE.replace('## Example', '## Use')), [
    '"## Example" is missing',
  ]);
  assert.deepEqual(await problemsOf(PAGE.replace('[Name]', 'See [Name]')), [
    '"## Example" must have a link to a folder in examples/ in its own paragraph',
  ]);
});

test('the parameters come before the example, and other sections can be between them', async () => {
  const parameters = '## Parameters\n\n- `element` is the element.\n\n';
  const page = PAGE.replace(parameters, '');
  assert.deepEqual(await problemsOf(`${page}\n${parameters}`), [
    '"## Parameters" must come before "## Example"',
  ]);
  assert.deepEqual(await problemsOf(PAGE.replace('## Example', '## Errors\n\n- One.\n\n$&')), []);
});

test('a heading in a code block is not a section', async () => {
  const page = PAGE.replace('## Parameters', '```sh\n## Parameters\n```');
  assert.deepEqual(await problemsOf(page), ['"## Parameters" is missing']);
});
