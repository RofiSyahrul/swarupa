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

const messages = (
  files: Record<string, string>,
  functions = ['bindText'],
  withoutPage: string[] = [],
) =>
  checkApiPages(new Map(Object.entries(files)), functions, withoutPage).map(
    ({ message }) => message,
  );

const problemsOf = (page: string) => messages({ [FILE]: page });

test('a complete page has no problem', () => {
  assert.deepEqual(problemsOf(PAGE), []);
});

test('each function needs a page with its name', () => {
  assert.deepEqual(messages({}), ['bindText() has no page docs/site/api/<group>/bind-text.md']);
});

test('a function in the list needs no page yet', () => {
  assert.deepEqual(messages({}, ['bindText'], ['bindText']), []);
});

test('the list has only functions that exist and have no page', () => {
  const message = 'remove "bindText" from the list of functions without a page';
  assert.deepEqual(messages({ [FILE]: PAGE }, ['bindText'], ['bindText']), [message]);
  assert.deepEqual(messages({}, [], ['bindText']), [message]);
});

test('a page without its function is an error', () => {
  assert.deepEqual(messages({ [FILE]: PAGE }, []), [
    'swarupa does not export a function for this page',
  ]);
  assert.deepEqual(messages({ [FILE]: PAGE, 'docs/site/guide/forms.md': '# Forms' }), []);
});

test('one function has one page', () => {
  assert.deepEqual(messages({ [FILE]: PAGE, 'docs/site/api/signals/bind-text.md': PAGE }), [
    'bindText() also has the page docs/site/api/page/bind-text.md',
  ]);
});

test('the title is the name of the function', () => {
  assert.deepEqual(problemsOf(PAGE.replace('# `bindText()`', '# Bind a text')), [
    'the title must be "# `bindText()`"',
  ]);
});

test('a paragraph comes after the title', () => {
  assert.deepEqual(problemsOf(PAGE.replace('Keeps a text equal to signals.\n\n', '')), [
    'a paragraph must come after the title',
  ]);
});

test('a code block with the call comes before the sections', () => {
  const problem = ['a code block with the call bindText(…) must come before the first "##"'];
  assert.deepEqual(problemsOf(PAGE.replace('bindText(element, read)', 'other(a)')), problem);
  const call = '```ts\nbindText(element, read)\n```\n\n';
  assert.deepEqual(
    problemsOf(PAGE.replace(call, '').replace('## Details\n\n', `$&${call}`)),
    problem,
  );
});

test('a call with parameters needs the section "Parameters"', () => {
  const page = PAGE.replace('## Parameters', '## Values');
  assert.deepEqual(problemsOf(page), ['"## Parameters" is missing']);
  assert.deepEqual(problemsOf(page.replace('bindText(element, read)', 'bindText()')), []);
});

test('the section "Example" has a running example', () => {
  assert.deepEqual(problemsOf(PAGE.replace('## Example', '## Use')), ['"## Example" is missing']);
  assert.deepEqual(problemsOf(PAGE.replace('[Name]', 'See [Name]')), [
    '"## Example" must have a link to a folder in examples/ in its own paragraph',
  ]);
});

test('the parameters come before the example, and other sections can be between them', () => {
  const parameters = '## Parameters\n\n- `element` is the element.\n\n';
  const page = PAGE.replace(parameters, '');
  assert.deepEqual(problemsOf(`${page}\n${parameters}`), [
    '"## Parameters" must come before "## Example"',
  ]);
  assert.deepEqual(problemsOf(PAGE.replace('## Example', '## Errors\n\n- One.\n\n$&')), []);
});

test('a heading in a code block is not a section', () => {
  const page = PAGE.replace('## Parameters', '```sh\n## Parameters\n```');
  assert.deepEqual(problemsOf(page), ['"## Parameters" is missing']);
});
