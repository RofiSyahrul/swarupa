import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readResults } from './benchmark-results.ts';

const file = {
  date: '2027-01-04T23:00:24.337Z',
  commit: 'abc1234def',
  computer: { cpu: 'Apple M2', cores: 8, memoryGB: 16, os: 'Darwin 27.0.0 arm64' },
};
const enhancers = {
  ...file,
  runtime: { chrome: '159.0' },
  packages: {
    lit: ['lit@3.3.3', 'lit-html@3.3.3'],
    'plain-javascript': [],
    swarupa: ['swarupa@1.0.0'],
  },
  rounds: 25,
};
const time = (script: number, total: number) => ({ script, total, rounds: [] });
/** One case with the times of plain JavaScript, Lit and Swarupa. */
const caseOf = (name: string, [plain, lit, swarupa]: [number, number][]) => ({
  name,
  unit: 'ms',
  libraries: {
    lit: time(...(lit ?? [0, 0])),
    'plain-javascript': time(...(plain ?? [0, 0])),
    swarupa: time(...(swarupa ?? [0, 0])),
  },
});

const groupsOf = (cases: ReturnType<typeof caseOf>[]) =>
  readResults({ ...enhancers, cases }).sections.map(({ title, charts }) => [
    title,
    charts.map((chart) => chart.name),
  ]);

test('the cases that Swarupa loses come first, and a loss is each lower median', () => {
  const groups = groupsOf([
    caseOf('win', [
      [2, 4],
      [3, 5],
      [1, 3],
    ]),
    caseOf('plain', [
      [1, 2],
      [3, 5],
      [2, 4],
    ]),
    caseOf('by 1%', [
      [0.5, 1],
      [0.99, 2],
      [1, 2],
    ]),
    caseOf('only with layout', [
      [4, 9],
      [3, 4],
      [2, 5],
    ]),
    caseOf('equal', [
      [2, 4],
      [2, 4],
      [2, 4],
    ]),
  ]);
  assert.deepEqual(groups, [
    ['Another library is faster: 2 of 5 cases', ['by 1%', 'only with layout']],
    ['Only plain JavaScript is faster: 1 of 5 cases', ['plain']],
    ['Swarupa is the fastest: 2 of 5 cases', ['win', 'equal']],
  ]);
});

test('the fastest library is first, and its bar is a part of the longest one', () => {
  const [group] = readResults({
    ...enhancers,
    cases: [
      caseOf('a', [
        [1, 2],
        [6, 8],
        [2, 3],
      ]),
    ],
  }).sections;
  assert.deepEqual(group?.charts[0]?.bars, [
    {
      name: 'Plain JavaScript',
      isSwarupa: false,
      text: '1.00 ms',
      detail: '2.00 with layout',
      width: 12.5,
      layoutWidth: 12.5,
    },
    {
      name: 'Swarupa',
      isSwarupa: true,
      text: '2.00 ms',
      detail: '3.00 with layout',
      width: 25,
      layoutWidth: 12.5,
    },
    {
      name: 'Lit',
      isSwarupa: false,
      text: '6.00 ms',
      detail: '8.00 with layout',
      width: 75,
      layoutWidth: 25,
    },
  ]);
});

test('the sequence follows the full bars, so a library that wins only with layout is above', () => {
  const [group] = readResults({
    ...enhancers,
    cases: [
      caseOf('a', [
        [1, 2],
        [3, 4],
        [2, 5],
      ]),
    ],
  }).sections;
  assert.deepEqual(
    group?.charts[0]?.bars.map(({ name }) => name),
    ['Plain JavaScript', 'Lit', 'Swarupa'],
  );
});

test('memory is in KB, and the size of the code is in bytes', () => {
  const results = readResults({
    ...enhancers,
    sizes: { swarupa: 3038, lit: 8837 },
    cases: [
      { name: 'memory', libraries: { swarupa: { bytes: 1_126_400 }, lit: { bytes: 2_252_800 } } },
    ],
  });
  const textsOf = (bars: { name: string; text: string }[] = []) =>
    bars.map(({ name, text }) => [name, text]);
  assert.equal(
    results.sections[0]?.title,
    'Swarupa is the fastest, or needs the least memory: 1 of 1 cases',
  );
  assert.deepEqual(textsOf(results.sections[0]?.charts[0]?.bars), [
    ['Swarupa', '1,100 KB'],
    ['Lit', '2,200 KB'],
  ]);
  assert.deepEqual(textsOf(results.sections[1]?.charts[0]?.bars), [
    ['Swarupa', '3,038 bytes'],
    ['Lit', '8,837 bytes'],
  ]);
});

const signals = {
  ...file,
  runtime: { node: '24.22.2', v8: '13.6' },
  versions: { swarupa: '1.0.0', 'alien-signals': '3.2.1' },
  processes: 15,
  rounds: 500,
};

test('a signal case shows both levels of a time', () => {
  const engines = {
    swarupa: { ms: 0.3184, levels: [0.3011, 0.3602] },
    'alien-signals': { ms: 0.3222 },
  };
  const [group] = readResults({ ...signals, cases: [{ name: 'a', engines }] }).sections;
  assert.deepEqual(
    group?.charts[0]?.bars.map(({ name, text, detail }) => [name, text, detail]),
    [
      ['Swarupa', '0.318 ms', '0.301 or 0.360'],
      ['alien-signals', '0.322 ms', undefined],
    ],
  );
});

test('a reader can hide each library, but not Swarupa', () => {
  const engines = { swarupa: { ms: 1 }, '@solidjs/signals': { ms: 3 }, 'alien-signals': { ms: 2 } };
  const cases = [
    { name: 'a', engines },
    { name: 'b', engines },
  ];
  const sizes = { swarupa: 1, lit: 2 };
  assert.deepEqual(readResults({ ...signals, cases, sizes }).libraries, [
    'alien-signals',
    'Lit',
    'Solid',
  ]);
});

test('the facts name the date, the computer, the browser or Node, and the versions', () => {
  const textsOf = (results: Parameters<typeof readResults>[0]) =>
    readResults(results).facts.map(({ name, text }) => `${name}: ${text}`);
  assert.deepEqual(textsOf({ ...enhancers, cases: [] }), [
    'Date: 2027-01-04',
    'Computer: Apple M2, 8 cores, 16 GB, Darwin 27.0.0 arm64',
    'Browser: Chrome 159.0',
    'Rounds: 25',
    'Versions: lit@3.3.3, lit-html@3.3.3, swarupa@1.0.0',
  ]);
  assert.deepEqual(textsOf({ ...signals, cases: [] }).slice(2), [
    'Runtime: Node 24.22.2, V8 13.6',
    'Rounds: 500 in each of 15 processes',
    'Versions: swarupa@1.0.0, alien-signals@3.2.1',
  ]);
});

test('a library without a name, and a case without Swarupa, are errors', () => {
  const read = (libraries: Record<string, { bytes: number }>) =>
    readResults({ ...enhancers, cases: [{ name: 'a', libraries }] });
  assert.throws(() => read({ swarupa: { bytes: 1 }, other: { bytes: 2 } }), /name of other/);
  assert.throws(() => read({ lit: { bytes: 1 } }), /"a" has no result of Swarupa/);
});
