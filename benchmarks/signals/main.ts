/**
 * Compare the signals of `swarupa` with other signal engines. Prints a table of median times, and
 * writes a JSON file.
 * Usage: pnpm bench signals [--quick | --record]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeRun, readOptions, writeResults } from '../shared/command.ts';
import { watchPrograms } from '../shared/programs.ts';
import { median, takeTurns } from '../shared/statistics.ts';
import { cases } from './cases.ts';
import { engines } from './engines.ts';
import { type Measurement, measureInProcess } from './processes.ts';
import { checkResults } from './results.ts';

const options = readOptions();
const processes = options.quick ? 1 : 5;
const rounds = options.quick ? 5 : 100;
const engineNames = Object.keys(engines);
const watcher = options.quick ? undefined : watchPrograms();

function installedVersion(name: string): string {
  const file = join(import.meta.dirname, '..', 'node_modules', name, 'package.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

/** All measurements of one case. The engines take turns. */
function measureCase(name: string) {
  const measurements: (Measurement & { engine: string })[] = [];
  watcher?.start(name);
  for (let turn = 0; turn < processes; turn++) {
    for (const engine of takeTurns(engineNames, turn)) {
      measurements.push({ engine, ...measureInProcess(engine, name, rounds) });
    }
    watcher?.look();
  }
  checkResults(name, measurements);

  const byEngine = engineNames.map((engine) => {
    const medians = measurements.filter((one) => one.engine === engine).map(({ ms }) => ms);
    return [engine, { ms: median(medians), medians }] as const;
  });
  return { name, engines: Object.fromEntries(byEngine) };
}

const { date, commit, computer } = describeRun();
const results = {
  date,
  commit,
  versions: Object.fromEntries(engineNames.map((name) => [name, installedVersion(name)])),
  runtime: { node: process.versions.node, v8: process.versions.v8 },
  computer,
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

if (watcher) console.log(watcher.report());
const file = writeResults('signals', results, options);
console.log(`✓ All engines calculated the same results: ${file}`);
