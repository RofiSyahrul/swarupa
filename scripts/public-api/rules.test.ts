import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareApi, makeApi, readTypes } from './rules.ts';

test('an exported type gets "export", and a type that only an export uses is separate', () => {
  const types = [
    'type Fn = () => void;',
    'interface Signal<T> {\n  value: T;\n}',
    'export declare function effect(fn: Fn): Fn;',
    'export type { Signal };',
  ].join('\n');
  assert.deepEqual(readTypes(types), {
    exported: [
      'export interface Signal<T> { value: T; }',
      'export declare function effect(fn: Fn): Fn;',
    ],
    used: ['type Fn = () => void;'],
  });
});

test('the sequence of the source changes nothing, and overloads keep theirs', () => {
  const b = 'export declare function b(): void;';
  const a = [
    'export declare function a(x: string): void;',
    'export declare function a(x: number): void;',
  ];
  assert.deepEqual(readTypes([b, ...a].join('\n')).exported, [...a, b]);
  assert.deepEqual(readTypes([...a, b].join('\n')).exported, [...a, b]);
});

test('comments change nothing, also inside a declaration', () => {
  const plain =
    'export interface Row {\n  host: string;\n  get(): void;\n}\nexport declare function a(): void;';
  const commented = [
    '/** A row. */',
    'export interface Row {',
    '  // The element.',
    '  host: string;',
    '  /**',
    '   * Find it.',
    '   */',
    '  get(): void;',
    '}',
    '/** Do it. */',
    'export declare function a(): void;',
    '//# sourceMappingURL=index.d.ts.map',
  ].join('\n');
  assert.deepEqual(readTypes(commented), readTypes(plain));
});

test('of a comment, only "@deprecated" and its text stay', () => {
  const types = [
    '/**',
    ' * Do it.',
    ' * @deprecated Use `b()`. It is',
    ' * faster.',
    ' * @returns nothing',
    ' */',
    'export declare function a(): void;',
    '/** @deprecated */',
    'interface Row {',
    '  /** The element. @deprecated is a word here. */',
    '  host: string;',
    '  /** @deprecated Use `host`. */',
    '  root: string;',
    '}',
    'export type { Row };',
  ].join('\n');
  assert.deepEqual(readTypes(types).exported, [
    '/** @deprecated */\nexport interface Row { host: string;\n/** @deprecated Use `host`. */\nroot: string; }',
    '/** @deprecated Use `b()`. It is faster. */\nexport declare function a(): void;',
  ]);
});

test('an export with a different name shows both names', () => {
  const types = [
    'declare const _default: number;',
    'interface Options$1 { a: string; }',
    'export { _default as default, type Options$1 as Options };',
  ].join('\n');
  assert.deepEqual(readTypes(types), {
    exported: ['export { type Options$1 as Options };', 'export { _default as default };'],
    used: ['interface Options$1 { a: string; }', 'declare const _default: number;'],
  });
});

test('an export with a different name keeps its "@deprecated"', () => {
  const types = '/** @deprecated Use b. */\ndeclare const c: number;\nexport { c as default };';
  assert.deepEqual(readTypes(types).exported, [
    '/** @deprecated Use b. */\nexport { c as default };',
  ]);
});

test('an export that the build imports from another package stays', () => {
  const types = 'import { Signal, computed } from "swarupa";\nexport { type Signal, computed };';
  assert.deepEqual(readTypes(types), {
    exported: ['export { type Signal };', 'export { computed };'],
    used: ['import { Signal, computed } from "swarupa";'],
  });
});

test('one statement can declare an export and a private value', () => {
  const types = 'declare const a: number, b: string;\nexport { b };';
  assert.deepEqual(readTypes(types), {
    exported: ['export { b };'],
    used: ['declare const a: number, b: string;'],
  });
});

test('an export from another package stays, and an entry can have no exports', () => {
  const types = 'import { Node } from "other";\nexport { a } from "other";\nexport * from "more";';
  assert.deepEqual(readTypes(types), {
    exported: ['export * from "more";', 'export { a } from "other";'],
    used: ['import { Node } from "other";'],
  });
  assert.deepEqual(readTypes('export {};'), { exported: [], used: [] });
});

test('the file has a section for each entry and for the names that a user of swarupa-lint writes', () => {
  const api = makeApi([
    { title: 'swarupa', blocks: [{ language: 'ts', code: 'export type A = B;\n' }] },
    {
      title: 'swarupa-lint',
      blocks: [{ text: 'The names.', language: 'json', code: '{}\n' }],
    },
    { title: 'swarupa-testing/node', blocks: [] },
  ]);
  const [, ...sections] = api.split('\n## ');
  assert.deepEqual(sections, [
    '`swarupa`\n\n```ts\nexport type A = B;\n```\n',
    '`swarupa-lint`\n\nThe names.\n\n```json\n{}\n```\n',
    '`swarupa-testing/node`\n\nThis entry has no exports.\n',
  ]);
});

test('equal texts have no difference', () => {
  assert.equal(compareApi('a\nb\n', 'a\nb\n'), null);
});

test('the error has the changed lines with their place, and the command that updates the file', () => {
  const file = [
    '## `swarupa`',
    'export interface A {',
    '  value: string;',
    '  name: string;',
    '}',
    'export type B = 1;',
    '## `swarupa-testing`',
    'export type C = 1;',
  ];
  const current = file
    .with(2, '  value: number;')
    .with(3, '  name: number;')
    .with(7, 'export type C = 2;');
  assert.equal(
    compareApi(file.join('\n'), current.join('\n')),
    [
      'docs/public-api.md does not agree with the code:',
      '  ## `swarupa`',
      '  export interface A {',
      '-   value: string;',
      '-   name: string;',
      '+   value: number;',
      '+   name: number;',
      '  ## `swarupa-testing`',
      '- export type C = 1;',
      '+ export type C = 2;',
      'If you want this change of the public API, run `pnpm api:update` and commit the file.',
    ].join('\n'),
  );
});
