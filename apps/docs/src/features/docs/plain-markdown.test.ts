import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markdownOf } from './plain-markdown.ts';

const site = new URL('https://swarupa.example');
const sources = {
  '../../examples/save-button/index.html': '<save-button></save-button>\n',
  '../../examples/save-button/save-button.ts': "define('save-button', setup);\n",
  '../../examples/page-header/index.html': '<page-header></page-header>\n',
  '../../examples/page-header/page-header.ts': '// ```\n',
};
const time = (script: number, total: number) => ({ script, total });
const enhancers = {
  date: '2027-01-04T23:00:24.337Z',
  commit: 'abc1234def',
  computer: { cpu: 'Apple M2', cores: 8, memoryGB: 16, os: 'Darwin 27.0.0 arm64' },
  runtime: { chrome: '159.0' },
  packages: { lit: ['lit@3.3.3'], swarupa: ['swarupa@1.0.0'] },
  rounds: 25,
  sizes: { lit: 8837, swarupa: 3038 },
  cases: [
    { name: 'Won', libraries: { lit: time(3, 5), swarupa: time(1, 2) } },
    { name: 'Lost', libraries: { lit: time(1, 2), swarupa: time(3, 5) } },
    { name: 'Memory', libraries: { swarupa: { bytes: 2_252_800 }, lit: { bytes: 1_126_400 } } },
  ],
};
const results = new Map([['enhancers', enhancers]]);
const read = (body: string) => markdownOf({ id: 'guide/events', body }, { site, sources, results });

test('a link to a page opens the Markdown of the page', () => {
  assert.equal(
    read('See [`on()`](../api/setup/on.md#limits "on.md") and “[lists](lists.md)”.'),
    'See [`on()`](https://swarupa.example/api/setup/on.md#limits "on.md") and “[lists](https://swarupa.example/guide/lists.md)”.\n',
  );
});

test('a link to a section of the same page has the address of the page', () => {
  assert.equal(read('[a](#limits)'), '[a](https://swarupa.example/guide/events.md#limits)\n');
});

test('a link that the Markdown cannot change is an error with its file', () => {
  assert.throws(() => read('[a][b]\n\n[b]: lists.md'), /guide\/events\.md.*lists\.md/);
  assert.throws(() => read('[a](my\\_lists.md)'), /guide\/events\.md.*without an escape/);
  assert.throws(() => read('[](../../../examples/save-button/)'), /guide\/events\.md.*text/);
});

test('a link whose text is its address changes only the address', () => {
  assert.equal(
    read('See [lists.md](lists.md).'),
    'See [lists.md](https://swarupa.example/guide/lists.md).\n',
  );
});

test('a link to a demo, a page of the site or a file of the repo opens the same as on the site', () => {
  assert.equal(
    read(
      '- [a](../../../examples/planet-table/)\n- [b](/cities)\n- [c](../../adr/0004-own-signals.md)',
    ),
    [
      '- [a](https://swarupa.example/demos/table)',
      '- [b](https://swarupa.example/cities)',
      '- [c](https://github.com/RofiSyahrul/swarupa/blob/main/docs/adr/0004-own-signals.md)\n',
    ].join('\n'),
  );
});

test('all other text stays the same', () => {
  const body = [
    '# `on()`',
    '[b](https://astro.build) and `[c](lists.md)`',
    '```md\n[d](lists.md)\n\n[Save](../../../examples/save-button/)\n```',
    '| A | B |\n|---|---|\n| 1 | “2” |',
  ].join('\n\n');
  assert.equal(read(`\n${body}\n\n`), `${body}\n`);
});

test('an example becomes its title and its files', () => {
  assert.equal(
    read('Before.\n\n[Save `button`](../../../examples/save-button/)\n\nAfter.'),
    [
      'Before.',
      'Example: [Save `button`](https://github.com/RofiSyahrul/swarupa/tree/main/examples/save-button)',
      '`save-button.ts`:',
      "```ts\ndefine('save-button', setup);\n```",
      '`index.html`:',
      '```html\n<save-button></save-button>\n```',
      'After.\n',
    ].join('\n\n'),
  );
});

test('an example in a sentence stays a link', () => {
  assert.equal(
    read('See [Save](../../../examples/save-button/).'),
    'See [Save](https://github.com/RofiSyahrul/swarupa/tree/main/examples/save-button).\n',
  );
});

test('an example with its own page has a link to it, and a longer fence around a fence', () => {
  const text = read('[Page header](../../../examples/page-header/)');
  assert.match(text, /\(https:\/\/swarupa\.example\/examples\/page-header\)/);
  assert.match(text, /^````ts\n\/\/ ```\n````$/m);
});

test('recorded results become tables, with the losses first', () => {
  const text = read('[Results](../../../benchmarks/results/enhancers.json)');
  const [intro, ...parts] = text.trimEnd().split(/\n\n(?=### )/);
  assert.match(intro ?? '', /charts/);
  assert.deepEqual(parts.slice(0, 3), [
    [
      '### Another library is faster, or needs less memory: 2 of 3 cases\n',
      '| Case | Swarupa | Lit |',
      '|---|---|---|',
      '| Lost | 3.00 ms (5.00 with layout) | 1.00 ms (2.00 with layout) |',
      '| Memory | 2,200 KB | 1,100 KB |',
    ].join('\n'),
    [
      '### Swarupa is the fastest: 1 of 3 cases\n',
      '| Case | Swarupa | Lit |',
      '|---|---|---|',
      '| Won | 1.00 ms (2.00 with layout) | 3.00 ms (5.00 with layout) |',
    ].join('\n'),
    [
      '### Size of the code\n',
      '| Case | Swarupa | Lit |',
      '|---|---|---|',
      '| Components and library, minified, with gzip | 3,038 bytes | 8,837 bytes |',
    ].join('\n'),
  ]);
  assert.match(
    parts[3] ?? '',
    /^### How this run was made\n\n- Date: 2027-01-04\n- Computer: Apple M2/,
  );
  assert.match(parts[3] ?? '', /\/tree\/abc1234def\)/);
  assert.match(parts[3] ?? '', /\/blob\/main\/benchmarks\/results\/enhancers\.json\)/);
});

test('results without a file are an error', () => {
  assert.throws(() => read('[R](../../../benchmarks/results/other.json)'), /other\.json/);
});
