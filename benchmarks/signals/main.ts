/**
 * Compare the signals of `swarupa` with other signal engines. Prints a table of median times, and
 * writes a JSON file.
 * Usage: pnpm bench [--quick | --record]
 *   --quick   Check that all cases work. The times are not useful.
 *   --record  Write the results for the documentation.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { arch, cpus, release, totalmem, type } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { cases } from './cases.ts';
import { engines } from './engines.ts';
import { type Measurement, measureInProcess } from './processes.ts';
import { checkResults, median } from './results.ts';

const BENCHMARKS = join(import.meta.dirname, '..');
const REPO = join(BENCHMARKS, '..');

const { quick, record } = parseArgs({
  options: {
    quick: { type: 'boolean', default: false },
    record: { type: 'boolean', default: false },
  },
}).values;
if (quick && record) {
  throw new Error('--record needs a full run, without --quick');
}

const processes = quick ? 1 : 5;
const rounds = quick ? 5 : 100;
const engineNames = Object.keys(engines);

const git = (...args: string[]) =>
  execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim();

function checkNoChanges() {
  const paths = ['benchmarks', 'packages/swarupa', 'pnpm-lock.yaml', ':!benchmarks/results'];
  const changes = git('status', '--porcelain', '--', ...paths);
  if (changes) {
    throw new Error(`Commit these changes before --record, or remove them:\n${changes}`);
  }
}

function installedVersion(name: string): string {
  const file = join(BENCHMARKS, 'node_modules', name, 'package.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

/** All measurements of one case. The engines take turns, and each turn starts with another engine. */
function measureCase(name: string) {
  const measurements: (Measurement & { engine: string })[] = [];
  for (let turn = 0; turn < processes; turn++) {
    const start = turn % engineNames.length;
    for (const engine of [...engineNames.slice(start), ...engineNames.slice(0, start)]) {
      measurements.push({ engine, ...measureInProcess(engine, name, rounds) });
    }
  }
  checkResults(name, measurements);

  const byEngine = engineNames.map((engine) => {
    const medians = measurements.filter((one) => one.engine === engine).map(({ ms }) => ms);
    return [engine, { ms: median(medians), medians }] as const;
  });
  return { name, engines: Object.fromEntries(byEngine) };
}

if (record) checkNoChanges();

const results = {
  date: new Date().toISOString(),
  commit: git('rev-parse', 'HEAD'),
  versions: Object.fromEntries(engineNames.map((name) => [name, installedVersion(name)])),
  runtime: { node: process.versions.node, v8: process.versions.v8 },
  // Without the name of the computer or the user, because the repo is public.
  computer: {
    cpu: cpus()[0]?.model ?? 'unknown',
    cores: cpus().length,
    memoryGB: Math.round(totalmem() / 2 ** 30),
    os: `${type()} ${release()} ${arch()}`,
  },
  processes,
  rounds,
  cases: Object.keys(cases).map(measureCase),
};

console.log(`Median times in ms: ${processes} × ${rounds} rounds (Node ${process.version})`);
console.table(
  Object.fromEntries(
    results.cases.map((one) => [
      one.name,
      Object.fromEntries(
        Object.entries(one.engines).map(([engine, { ms }]) => [engine, ms.toFixed(3)]),
      ),
    ]),
  ),
);

// Each process loads the code again, so a change during the run is in the results.
if (record) checkNoChanges();

// A quick run keeps the file of the last full run.
const file = record
  ? join(BENCHMARKS, 'results', 'signals.json')
  : join(REPO, '.scratch', 'benchmarks', quick ? 'signals-quick.json' : 'signals.json');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${JSON.stringify(results, null, 2)}\n`);
console.log(`✓ All engines calculated the same results: ${relative(REPO, file)}`);
