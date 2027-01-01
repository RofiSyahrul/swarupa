import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Program, parsePrograms, readPrograms, watchPrograms } from './programs.ts';

const RUN = 100;

/** One second passes between two looks. The search fails in a look without a list. */
function watch(...looks: (Program[] | undefined)[]) {
  let ms = 0;
  return watchPrograms({
    self: RUN,
    read: () => {
      const programs = looks.shift();
      if (!programs) throw new Error('spawn ps ENOENT');
      return programs;
    },
    now: () => {
      ms += 1000;
      return ms;
    },
  });
}

const program = (pid: number, name: string, seconds: number, parent = 1): Program => ({
  pid,
  parent,
  seconds,
  name,
});

test('a program that used half of a core has its name, its use and the case', () => {
  const watcher = watch(
    [program(7, 'indexer', 40)],
    [program(7, 'indexer', 40.5)],
    [program(7, 'indexer', 40.5)],
    [program(7, 'indexer', 40.9)],
  );
  watcher.start('Diamond');
  watcher.look();
  watcher.start('Chain');
  watcher.look();
  const report = watcher.report();
  assert.match(report, /"Diamond": indexer 50%/);
  assert.doesNotMatch(report, /Chain/);
});

test('a case counts all its turns, and nothing between them', () => {
  const watcher = watch(
    [program(7, 'indexer', 10)],
    [program(7, 'indexer', 10.8)],
    [program(7, 'indexer', 10.8)],
    [program(7, 'indexer', 11.8)],
    [program(7, 'indexer', 20)],
    [program(7, 'indexer', 20.4)],
  );
  watcher.start('Diamond');
  watcher.look();
  watcher.start('Chain');
  watcher.look();
  watcher.start('Diamond');
  watcher.look();
  const lines = watcher.report().split('\n').slice(1);
  assert.deepEqual(lines, ['  "Diamond": indexer 60%', '  "Chain": indexer 100%']);
});

/** Each number is the use of one core in one turn. Another case runs between two turns. */
function watchTurns(uses: number[]) {
  let seconds = 0;
  const looks = uses.flatMap((use) => {
    const before = [program(7, 'indexer', seconds)];
    seconds += use;
    const after = [program(7, 'indexer', seconds)];
    return [before, after, after, after];
  });
  const watcher = watch(...looks);
  for (const _ of uses) {
    for (const name of ['Diamond', 'Chain']) {
      watcher.start(name);
      watcher.look();
    }
  }
  return watcher.report();
}

const turns = (busy: number, all: number, use: number) =>
  Array.from({ length: all }, (_, turn) => (turn < busy ? use : 0));

test('a program that used all 16 cores for a short time is not in the report', () => {
  assert.match(watchTurns(turns(2, 15, 16)), /^✓/);
  assert.match(watchTurns(turns(2, 25, 16)), /^✓/);
});

test('a program that used one core is in the report from half of the turns', () => {
  for (const [half, all] of [
    [8, 15],
    [13, 25],
  ] as const) {
    assert.match(watchTurns(turns(half, all, 1)), /\n {2}"Diamond": indexer 100%$/);
    assert.match(watchTurns(turns(half - 1, all, 1)), /^✓/);
  }
});

test('a look says if one program disturbed the turn before it', () => {
  const at = (indexer: number, updater: number) => [
    program(7, 'indexer', indexer),
    program(8, 'updater', updater),
  ];
  const watcher = watch(at(0, 0), at(0.5, 0), at(0.9, 0.4), undefined, at(5, 5));
  watcher.start('Diamond');
  // The last two turns have no complete search.
  const looks = Array.from({ length: 4 }, () => watcher.look());
  assert.deepEqual(looks, [true, false, false, false]);
});

test('a turn in which the search fails does not count', () => {
  const at = (seconds: number) => [program(7, 'indexer', seconds)];
  const watcher = watch(at(0), at(1), undefined, at(1), at(1), at(1));
  for (let turn = 0; turn < 3; turn++) {
    watcher.start('Diamond');
    watcher.look();
  }
  const report = watcher.report();
  // The median of 100% and 0%. A third turn with 0% changes it to 0%.
  assert.match(report, /"Diamond": indexer 50%/);
  assert.match(report, /not complete/);
});

test('the processes of one program count together, also when they start or end during the case', () => {
  const watcher = watch(
    [program(7, 'browser', 10), program(8, 'browser', 10)],
    [program(7, 'browser', 10.3), program(9, 'browser', 0.4)],
    [program(7, 'browser', 10.6), program(9, 'browser', 0.7)],
  );
  watcher.start('Diamond');
  watcher.look();
  watcher.look();
  assert.match(watcher.report(), /"Diamond": browser 65%/);
});

test('a new process with the pid of an old one counts from its own start', () => {
  for (const before of [program(7, 'old', 0.4), program(7, 'new', 500)]) {
    const watcher = watch([before], [program(7, 'new', 0.8)]);
    watcher.start('Diamond');
    watcher.look();
    assert.match(watcher.report(), /"Diamond": new 80%/);
  }
});

test('the processes that the run started are not other programs', () => {
  const own = (seconds: number) => [
    // A child can come before its parent in the list.
    program(102, 'chrome', seconds, 101),
    program(RUN, 'node', seconds),
    program(101, 'chrome', seconds, RUN),
  ];
  const watcher = watch(own(0), [...own(5), program(7, 'chrome', 0.6)]);
  watcher.start('Diamond');
  watcher.look();
  assert.match(watcher.report(), /"Diamond": chrome 60%$/m);
});

test('a run without a disturbance says so', () => {
  const watcher = watch([program(7, 'indexer', 1)], [program(7, 'indexer', 1.4)]);
  watcher.start('Diamond');
  watcher.look();
  assert.match(watcher.report(), /^✓ No other program used 50% or more of one core/);
});

test('the program with the largest use comes first', () => {
  const watcher = watch([], [program(7, 'indexer', 0.6), program(8, 'updater', 1.5)]);
  watcher.start('Diamond');
  watcher.look();
  assert.match(watcher.report(), /"Diamond": updater 150%, indexer 60%/);
});

test('a search that fails does not stop the run, and the report has the case and the reason', () => {
  let reads = 0;
  const watcher = watchPrograms({
    read: () => {
      reads++;
      if (reads === 2) throw new Error('spawn ps ENOENT\n');
      return [];
    },
  });
  watcher.start('Diamond');
  watcher.look();
  watcher.look();
  const report = watcher.report();
  assert.match(report, /not complete.*\n {2}"Diamond": spawn ps ENOENT$/);
  assert.doesNotMatch(report, /✓/);
});

test('the list of macOS has minutes, and paths with spaces', () => {
  const text =
    '  791     1  78:36.52 /System/Some Folder/Some Helper (GPU)\n    7 791   0:00.05 (zsh)\n';
  assert.deepEqual(parsePrograms(text), [
    { pid: 791, parent: 1, seconds: 4716.52, name: 'Some Helper (GPU)' },
    { pid: 7, parent: 791, seconds: 0.05, name: '(zsh)' },
  ]);
});

test('the parts of an app on macOS have the name of the app', () => {
  const app = '/Applications/Some Browser.app/Contents';
  const text = [
    `7 1 0:01.00 ${app}/MacOS/Some Browser`,
    `8 7 0:01.00 ${app}/Frameworks/Helpers/Some Helper (GPU).app/Contents/MacOS/Some Helper (GPU)`,
  ].join('\n');
  assert.deepEqual(
    parsePrograms(text).map(({ name }) => name),
    ['Some Browser', 'Some Browser'],
  );
});

test('a process without a name does not stop the search', () => {
  assert.deepEqual(parsePrograms('  7     1   0:01.00 \n'), [
    { pid: 7, parent: 1, seconds: 1, name: 'without a name' },
  ]);
});

test('the list of Linux has hours and days, and names with a slash', () => {
  const text = '    1     0 2-01:00:05 systemd\n   20     2 00:01:00 kworker/0:1\n';
  assert.deepEqual(parsePrograms(text), [
    { pid: 1, parent: 0, seconds: 176_405, name: 'systemd' },
    { pid: 20, parent: 2, seconds: 60, name: 'kworker/0:1' },
  ]);
});

test('a list that nobody can read is an error', () => {
  assert.throws(() => parsePrograms('1 0 0:03,11 launchd'), /ps.*0:03,11/);
});

test('the list of this computer has this process', () => {
  const own = readPrograms().find(({ pid }) => pid === process.pid);
  assert.equal(own?.parent, process.ppid);
  assert.ok(own.seconds >= 0);
});
