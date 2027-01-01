/**
 * Compare the signals of `swarupa` with other signal engines. Prints a table of median times, and
 * writes a JSON file.
 * Usage: pnpm bench signals [--quick | --record]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeRun, readOptions, writeResults } from '../shared/command.ts';
import { watchPrograms } from '../shared/programs.ts';
import { takeTurns } from '../shared/statistics.ts';
import { cases } from './cases.ts';
import { engines } from './engines.ts';
import { type Measurement, measureInProcess } from './processes.ts';
import { checkResults, describeSummary, summarize } from './results.ts';

const options = readOptions();
// The README of this folder has the reasons for these numbers.
const processes = options.quick ? 1 : 15;
const warmUp = options.quick ? 0 : 500;
const rounds = options.quick ? 5 : 500;
const engineNames = Object.keys(engines);
const watcher = options.quick ? undefined : watchPrograms();

function installedVersion(name: string): string {
  const file = join(import.meta.dirname, '..', 'node_modules', name, 'package.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

interface EngineMeasurement extends Measurement {
  engine: string;
  isDisturbed: boolean;
}

/**
 * All measurements by the name of the case. Each turn measures all cases, so that a program that
 * disturbs the run for a short time changes only a few processes of each case.
 */
function measureAll(): Map<string, EngineMeasurement[]> {
  const all = new Map(Object.keys(cases).map((name) => [name, [] as EngineMeasurement[]]));
  for (let turn = 0; turn < processes; turn++) {
    for (const [name, measurements] of all) {
      watcher?.start(name);
      const measured = takeTurns(engineNames, turn).map((engine) => ({
        engine,
        ...measureInProcess(engine, name, { warmUp, rounds }),
      }));
      const isDisturbed = watcher?.look() ?? false;
      measurements.push(...measured.map((one) => ({ ...one, isDisturbed })));
      checkResults(name, measurements);
    }
  }
  return all;
}

function summarizeCase([name, measurements]: [string, EngineMeasurement[]]) {
  const byEngine = engineNames.map((engine) => {
    const own = measurements.filter((one) => one.engine === engine);
    return [engine, summarize(own)] as const;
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
  warmUp,
  rounds,
  cases: [...measureAll()].map(summarizeCase),
};

console.log(
  `Median times in ms: ${processes} × ${rounds} rounds after ${warmUp} for the warm-up (Node ${process.version})`,
);
console.table(
  Object.fromEntries(
    results.cases.map((one) => [
      one.name,
      Object.fromEntries(
        Object.entries(one.engines).map(([engine, summary]) => [engine, describeSummary(summary)]),
      ),
    ]),
  ),
);

if (watcher) console.log(watcher.report());
const file = writeResults('signals', results, options);
console.log(`✓ All engines calculated the same results: ${file}`);
