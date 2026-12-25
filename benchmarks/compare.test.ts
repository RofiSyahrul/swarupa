import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

function compare(t: TestContext, ...contents: unknown[]) {
  const folder = mkdtempSync(join(tmpdir(), 'swarupa-compare-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const files = contents.map((content, index) => {
    const file = join(folder, `${index}.json`);
    writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
    return file;
  });
  return spawnSync(process.execPath, [join(import.meta.dirname, 'compare.ts'), ...files], {
    encoding: 'utf8',
  });
}

let runs = 0;
/** Each run has its own date. */
const nextDate = () => new Date(runs++).toISOString();

const signals = (ms: number, more: object = {}) => ({
  date: nextDate(),
  commit: 'abc',
  ...more,
  cases: [{ name: 'Diamond', engines: { swarupa: { ms, medians: [ms] } } }],
});

const enhancers = (script: number, total: number, bytes: number, more: object = {}) => ({
  date: nextDate(),
  commit: 'abc',
  ...more,
  cases: [
    { name: 'Start', unit: 'ms', libraries: { swarupa: { script, total, rounds: [] } } },
    { name: 'Memory', unit: 'bytes', libraries: { swarupa: { bytes, rounds: [] } } },
  ],
});

test('a time that changed by more than 10% and 0.02 ms differs', (t) => {
  const { status, stdout } = compare(t, signals(1), signals(1.2));
  assert.equal(status, 0);
  assert.match(stdout, /Diamond.*swarupa.*ms.*1\.000.*1\.200.*\+20\.0%/);
  assert.match(stdout, /1 of 1 medians differs/);
});

test('a time that became much shorter differs too', (t) => {
  assert.match(compare(t, signals(1), signals(0.8)).stdout, /-20\.0%/);
});

test('a time that changed by less than 10% agrees', (t) => {
  assert.match(compare(t, signals(1), signals(1.09)).stdout, /✓ All 1 medians agree/);
});

test('a time that changed by less than 0.02 ms agrees, also when this is more than 10%', (t) => {
  assert.match(compare(t, signals(0.01), signals(0.025)).stdout, /✓ All 1 medians agree/);
});

test('the script time, the total time and the memory each have a median', (t) => {
  const { stdout } = compare(t, enhancers(1, 2, 1000), enhancers(1, 3, 1200));
  assert.match(stdout, /Start.*swarupa.*total.*\+50\.0%/);
  assert.match(stdout, /Memory.*swarupa.*bytes.*\+20\.0%/);
  assert.match(stdout, /2 of 3 medians differ/);
});

test('a median that only one file has differs', (t) => {
  const more = signals(1);
  more.cases.push({ name: 'Chain', engines: { swarupa: { ms: 1, medians: [1] } } });
  assert.match(compare(t, signals(1), more).stdout, /Chain.*only in the new file/);
  assert.match(compare(t, more, signals(1)).stdout, /Chain.*only in the old file/);
});

test('the possible causes are the changes in the code, the versions and the computer', (t) => {
  const { stdout } = compare(
    t,
    signals(1, { versions: { solid: '2.0.6', preact: '1.15.0' }, computer: { cpu: 'M2' } }),
    signals(1, { versions: { solid: '2.1.0', preact: '1.15.0' }, commit: 'def' }),
  );
  assert.match(stdout, /commit: abc → def/);
  assert.match(stdout, /versions\.solid: 2\.0\.6 → 2\.1\.0/);
  assert.match(stdout, /computer\.cpu: M2 → nothing/);
  assert.doesNotMatch(stdout, /preact|date/);
});

test('a change of exactly 10% agrees', (t) => {
  assert.match(compare(t, signals(1), signals(1.1)).stdout, /✓ All 1 medians agree/);
});

test('a median that was zero has no percentage', (t) => {
  const { stdout } = compare(t, signals(0), signals(1));
  assert.match(stdout, /Diamond.*0\.000.*1\.000.*from zero/);
});

test('a new package does not change the versions of the others', (t) => {
  const { stdout } = compare(
    t,
    enhancers(1, 1, 1, { packages: { lit: ['lit@3.0.0', 'lit-html@3.0.0'] } }),
    enhancers(1, 1, 1, { packages: { lit: ['@lit/x@1.0.0', 'lit@3.0.0', 'lit-html@3.1.0'] } }),
  );
  assert.match(stdout, /packages\.lit\.@lit\/x: nothing → 1\.0\.0/);
  assert.match(stdout, /packages\.lit\.lit-html: 3\.0\.0 → 3\.1\.0/);
  assert.doesNotMatch(stdout, /lit\.lit:/);
});

test('two files of the same run are an error', (t) => {
  const one = signals(1);
  const { status, stderr } = compare(t, one, one);
  assert.equal(status, 1);
  assert.match(stderr, /0\.json and .*1\.json are from the same run/);
});

test('a median without a number is an error with the case and the library', (t) => {
  // JSON.stringify() writes NaN as null.
  const { status, stderr } = compare(t, signals(1), signals(Number.NaN));
  assert.equal(status, 1);
  assert.match(stderr, /1\.json has no number for "Diamond", swarupa, ms/);
});

test('two different benchmarks are an error', (t) => {
  const { status, stderr } = compare(t, signals(1), enhancers(1, 1, 1));
  assert.equal(status, 1);
  assert.match(stderr, /no median in common/);
});

for (const [name, content] of Object.entries({ 'no JSON': 'oops', 'no cases': {} })) {
  test(`a file with ${name} is an error with its path`, (t) => {
    const { status, stderr } = compare(t, signals(1), content);
    assert.equal(status, 1);
    assert.match(stderr, /1\.json is not a result file/);
  });
}

test('a missing file is an error with its path', () => {
  const file = join(import.meta.dirname, 'compare.ts');
  const { status, stderr } = spawnSync(process.execPath, [file, 'no.json', 'no.json'], {
    encoding: 'utf8',
  });
  assert.equal(status, 1);
  assert.match(stderr, /no\.json/);
});

test('one file is an error with the usage', (t) => {
  const { status, stderr } = compare(t, signals(1));
  assert.equal(status, 1);
  assert.match(stderr, /Usage: pnpm bench:compare <old> <new>/);
});
