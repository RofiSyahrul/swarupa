/**
 * Measure one case of one engine, and print the result as JSON. `processes.ts` starts this file.
 * Usage: node measure.ts <engine> <case> <rounds>
 */
import { median } from '../shared/statistics.ts';
import { cases } from './cases.ts';
import { engines } from './engines.ts';
import type { Measurement } from './processes.ts';

const [engineName = '', caseName = '', rounds] = process.argv.slice(2);
const load = engines[engineName];
const prepare = cases[caseName];
if (!load) throw new Error(`There is no engine "${engineName}"`);
if (!prepare) throw new Error(`There is no case "${caseName}"`);

let sum = 0;
let runs = 0;
const { engine } = await load();
const { before, run, after } = prepare(engine, (value) => {
  sum += value;
  runs++;
});

const times = Array.from({ length: Number(rounds) }, () => {
  before?.();
  const start = performance.now();
  run();
  const time = performance.now() - start;
  after?.();
  return time;
});

const measurement: Measurement = { ms: median(times), sum, runs, pid: process.pid };
console.log(JSON.stringify(measurement));
