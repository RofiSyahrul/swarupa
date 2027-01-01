import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { cases } from '../enhancers/cases.ts';
import { findLibraries, runCases } from '../enhancers/run.ts';

const ENHANCERS = join(import.meta.dirname, '..', 'enhancers');
const LIBRARIES = join(ENHANCERS, 'libraries');
const TEST_LIBRARIES = join(ENHANCERS, 'test-libraries');

const testLibraries = findLibraries(TEST_LIBRARIES);
const testLibrary = (name: string) => ({ [name]: testLibraries[name] ?? '' });

const START = ['Start 1,000 components', 'Start a list of 1,000 rows'];
const COUNTERS = ['Update one value, 100 times in sequence', 'Update 1,000 values with one event'];
const MEMORY = ['Memory of 1,000 components', 'Memory of 1,000 rows'];
const REMOVE = 'Remove 1,000 components';
const ROWS = [
  'Update every tenth row',
  'Add 1,000 rows',
  'Remove every tenth row',
  'Reverse 1,000 rows',
  'Move the first row to the end',
];

test('the tests below know all cases', () => {
  const names = [...START, ...COUNTERS, ...MEMORY, REMOVE, ...ROWS];
  assert.deepEqual(names.sort(), Object.keys(cases).sort());
});

for (const [library, names] of [
  ['asleep', [...START, ...COUNTERS, ...MEMORY]],
  ['idle', [...ROWS, REMOVE]],
  ['late', [...START, ...ROWS, REMOVE]],
  ['shadow', ROWS],
] as const) {
  for (const name of names) {
    test(`the library "${library}" fails in "${name}"`, async () => {
      await assert.rejects(
        runCases({ libraries: testLibrary(library), rounds: 1, names: [name] }),
        // The runner names the library and the case, and then says what is wrong in the page.
        ({ message }: Error) =>
          message.startsWith(`${library}, "${name}": `) && message.includes('expected'),
      );
    });
  }
}

// `leaking` leaves the listener of each counter on the document. `silent` leaves one there and one on
// the window, and they change nothing on the page.
for (const [library, count] of [
  ['leaking', 1000],
  ['silent', 2],
] as const) {
  test(`the listeners that the library "${library}" leaves are an error`, async () => {
    await assert.rejects(
      runCases({ libraries: testLibrary(library), rounds: 1, names: [REMOVE] }),
      {
        message: `${library}, "${REMOVE}": After the case, the page has ${count} listeners for "add-all", expected 0`,
      },
    );
  });
}

for (const [time, name] of [
  ['immediately', 'Start 1,000 components'],
  ['in a later task', 'Start a list of 1,000 rows'],
] as const) {
  test(`an error that a library throws ${time} is an error of the runner`, async () => {
    await assert.rejects(runCases({ libraries: testLibrary('noisy'), rounds: 1, names: [name] }), {
      message: `noisy, "${name}": The page has an error\nA problem in a component`,
    });
  });
}

test('an error that a library writes to the console is an error of the runner', async () => {
  const names = ['Start 1,000 components'];
  await assert.rejects(runCases({ libraries: testLibrary('logging'), rounds: 1, names }), {
    message: `logging, "${names[0]}": The page has an error\nA problem in a component`,
  });
});

test('a new library needs only its folder, which can have its own HTML', async () => {
  const names = ['Start 1,000 components', 'Start a list of 1,000 rows'];
  const { results } = await runCases({ libraries: testLibrary('own-html'), rounds: 1, names });
  assert.deepEqual(
    results.map(({ name, libraries }) => [name, Object.keys(libraries)]),
    names.map((name) => [name, ['own-html']]),
  );
});

test('each turn measures all cases', async () => {
  const names = ['Start 1,000 components', 'Memory of 1,000 rows'];
  const calls: string[] = [];
  const { results } = await runCases({
    libraries: testLibrary('own-html'),
    rounds: 2,
    names,
    watcher: {
      start: (name) => calls.push(name),
      look: () => {
        calls.push('look');
        return false;
      },
      report: () => '',
    },
  });
  const turn = names.flatMap((name) => [name, 'look']);
  assert.deepEqual(calls, [...turn, ...turn]);
  assert.deepEqual(
    results.map(({ name, libraries }) => [name, libraries['own-html']?.rounds.length]),
    names.map((name) => [name, 2]),
  );
});

test('a library can have its elements in open shadow roots', async () => {
  const names = [...START, ...COUNTERS];
  const { results } = await runCases({ libraries: testLibrary('shadow'), rounds: 1, names });
  assert.deepEqual(
    results.map(({ name }) => name),
    names,
  );
});

/** The packages in the page of each library. */
const PACKAGES = {
  alpine: ['alpinejs'],
  catalyst: ['@github/catalyst'],
  lit: ['@lit-labs/ssr-client', '@lit/reactive-element', 'lit-element', 'lit-html', 'lit'],
  'petite-vue': ['petite-vue'],
  'plain-javascript': [],
  stimulus: ['@hotwired/stimulus'],
  swarupa: ['swarupa'],
};

const namesOf = (packages: string[]) => packages.map((one) => one.slice(0, one.lastIndexOf('@')));

// `pnpm bench --quick` runs all cases of the real libraries.
test('the result has the medians, each round and the packages of each library', async () => {
  const names = ['Update one value, 100 times in sequence', 'Memory of 1,000 rows'];
  const { results, packages, sizes } = await runCases({
    libraries: findLibraries(LIBRARIES),
    rounds: 2,
    names,
  });
  assert.deepEqual(
    Object.entries(packages).map(([library, all]) => [library, namesOf(all)]),
    Object.entries(PACKAGES),
  );
  assert.deepEqual(Object.keys(sizes), Object.keys(packages));
  assert.deepEqual(
    results.map(({ name, unit }) => [name, unit]),
    [
      [names[0], 'ms'],
      [names[1], 'bytes'],
    ],
  );
  const keys = [['script', 'total'], ['bytes']];
  for (const [index, { libraries }] of results.entries()) {
    assert.deepEqual(Object.keys(libraries), Object.keys(PACKAGES));
    for (const { rounds, ...medians } of Object.values(libraries)) {
      assert.equal(rounds.length, 2);
      for (const numbers of [medians, ...rounds]) {
        assert.deepEqual(Object.keys(numbers), keys[index]);
        // This finds an impossible number. It does not judge the speed.
        for (const number of Object.values(numbers)) assert.ok(number > 0);
      }
    }
  }
});
