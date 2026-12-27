import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDocs } from './rules.ts';

const SPEC = `# Bind an input

**Status:** planned. **Issue:** #8

## Decisions

1. **The signal wins.** The other bindings do the same.

## Out of scope

- Groups → #30
- Files → not planned

## Checks

| Criterion | Check |
|---|---|
`;

const messages = (files: Record<string, string>) => {
  const docs = new Map(Object.entries(files));
  return checkDocs(docs, (path) => docs.has(path)).map(({ message }) => message);
};

test('a correct spec has no problem', () => {
  assert.deepEqual(messages({ 'docs/specs/20270101-8-bind-an-input.md': SPEC }), []);
});

test('a spec needs an issue number in its name', () => {
  const [message] = messages({ 'docs/specs/20270101-bind-an-input.md': SPEC });
  assert.match(message ?? '', /YYYYMMDD-<issue>/);
});

test('the words in the name of a spec are 2 to 5', () => {
  for (const words of ['bind', 'one-two-three-four-five-six']) {
    const [message] = messages({ [`docs/specs/20270101-8-${words}.md`]: SPEC });
    assert.match(message ?? '', /2 to 5 words/);
  }
});

test('a spec can belong to more than one issue', () => {
  assert.deepEqual(messages({ 'docs/specs/20270101-8-9-bind-an-input.md': SPEC }), []);
});

test('two specs cannot have the same issue', () => {
  const [message] = messages({
    'docs/specs/20270101-8-bind-an-input.md': SPEC,
    'docs/specs/20270102-8-bind-again.md': SPEC,
  });
  assert.match(message ?? '', /same number/);
});

test('a spec for two issues cannot share one of them with another spec', () => {
  const [message] = messages({
    'docs/specs/20270101-8-bind-an-input.md': SPEC,
    'docs/specs/20270102-8-9-bind-again.md': SPEC,
  });
  assert.match(message ?? '', /same number/);
});

test('an item out of scope needs an owner', () => {
  const spec = SPEC.replace('Files → not planned', 'Files');
  const [message] = messages({ 'docs/specs/20270101-8-bind-an-input.md': spec });
  assert.match(message ?? '', /- Files/);
});

test('a spec needs a status, decisions, checks and the section out of scope', () => {
  assert.equal(messages({ 'docs/specs/20270101-8-bind-an-input.md': '# Empty' }).length, 4);
});

test('a superseded spec needs a link back', () => {
  const newer = SPEC.replace(
    '## Decisions',
    '**Supersedes:** [old](./20270101-8-old-spec.md) decision 1\n\n## Decisions',
  );
  const files = (older: string) => ({
    'docs/specs/20270101-8-old-spec.md': older,
    'docs/specs/20270201-9-new-spec.md': newer,
  });
  assert.match(messages(files(SPEC))[0] ?? '', /links back/);
  const pointer = '> **Superseded in part by [#9](./20270201-9-new-spec.md):** decision 1.\n\n';
  assert.deepEqual(messages(files(pointer + SPEC)), []);
});

test('a link must have a file', () => {
  assert.deepEqual(messages({ 'docs/a.md': '[b](../b.md#part)' }), [
    'link to a missing file: b.md',
  ]);
  assert.deepEqual(messages({ 'docs/a.md': '[b](../b.md#part)', 'b.md': '' }), []);
});

test('the check ignores web links, anchors and code', () => {
  const text = '[a](https://a.dev) [b](#b) `[c](c.md)`\n\n```md\n[d](d.md)\n```\n';
  assert.deepEqual(messages({ 'a.md': text }), []);
});

test('ADRs need a number that no other ADR has', () => {
  const found = messages({
    'docs/adr/0001-a.md': '',
    'docs/adr/0001-b.md': '',
    'docs/adr/c.md': '',
  });
  assert.equal(found.length, 2);
});

test('an image in HTML and a link at the end of a file need their file', () => {
  const markdown = '<source srcset="dark.svg"><img src="logo.svg">\n\n[notes]: notes.md\n';
  assert.deepEqual(messages({ 'README.md': markdown }), [
    'link to a missing file: dark.svg',
    'link to a missing file: logo.svg',
    'link to a missing file: notes.md',
  ]);
});
