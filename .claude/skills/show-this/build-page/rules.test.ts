import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addBrand, findMainWorktree, isPageName } from './rules.ts';

test('a page name has a date, an optional issue, and 2 to 5 words', () => {
  for (const name of [
    '20270104-8-add-bind',
    '20270104-8-9-add-bind',
    '20270104-how-effects-run',
    '20270104-8-one-two-three-four-five',
  ]) {
    assert.ok(isPageName(name), name);
  }
  for (const name of [
    '8-add-bind',
    '20270104-8',
    '20270104-8-bind',
    '20270104-bind',
    '20270104-8-one-two-three-four-five-six',
    '20270104-8-Add-Bind',
    '20270104-8-add_bind',
  ]) {
    assert.ok(!isPageName(name), name);
  }
});

test('the main worktree is the first one, also when its path has a space', () => {
  const list = [
    'worktree /code/my swarupa',
    'HEAD 97783ecb5edfe1cec8bb6476f532e02973444b24',
    'branch refs/heads/main',
    '',
    'worktree /code/worktrees/48',
    'HEAD 97783ecb5edfe1cec8bb6476f532e02973444b24',
    'branch refs/heads/48-show-each-pull-request',
    '',
  ].join('\n');
  assert.equal(findMainWorktree(list), '/code/my swarupa');
});

test('the brand replaces its link, and each font is in the page', () => {
  const tokens = '@font-face { src: url("fonts/a.woff2") format("woff2"); }\n:root { --x: 1px }';
  const source = '<head>\n<link rel="stylesheet" href="tokens.css">\n</head>';
  const files: Record<string, Buffer> = { 'fonts/a.woff2': Buffer.from('font') };
  assert.equal(
    addBrand(source, tokens, (path) => files[path] ?? assert.fail(path)),
    '<head>\n<style>@font-face { src: url("data:font/woff2;base64,Zm9udA==") format("woff2"); }\n:root { --x: 1px }</style>\n</head>',
  );
});

test('a source without the link to the brand gives an error', () => {
  assert.throws(
    () => addBrand('<head></head>', '', () => Buffer.from('')),
    /<link rel="stylesheet" href="tokens\.css">/,
  );
});
