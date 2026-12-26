/**
 * Measure one case of one engine, and print the result as JSON. `processes.ts` starts this file.
 * Usage: node measure.ts <engine> <case> <warm-up rounds> <rounds>
 */
import { median } from '../shared/statistics.ts';
import { cases } from './cases.ts';
import { engines } from './engines.ts';
import type { Measurement } from './processes.ts';
import { timeRounds } from './rounds.ts';

/** V8 discards the compiled code when an integer becomes too large. The sum thus starts again. */
const SUM_LIMIT = 2 ** 30;

const [engineName = '', caseName = '', warmUp, rounds] = process.argv.slice(2);
const load = engines[engineName];
const prepare = cases[caseName];
if (!load) throw new Error(`There is no engine "${engineName}"`);
if (!prepare) throw new Error(`There is no case "${caseName}"`);
if (!rounds) throw new Error('The number of rounds is missing');

let sum = 0;
let runs = 0;
const { engine } = await load();
const work = prepare(engine, (value) => {
  sum = (sum + value) % SUM_LIMIT;
  runs++;
});

const times = timeRounds(work, { warmUp: Number(warmUp), rounds: Number(rounds) });

const measurement: Measurement = { ms: median(times), sum, runs, pid: process.pid };
console.log(JSON.stringify(measurement));
