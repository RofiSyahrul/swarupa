/** The parts of the command that all benchmarks share: the options, the computer and the file. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { arch, cpus, release, totalmem, type } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { checkCode, currentCommit } from './code.ts';

const BENCHMARKS = join(import.meta.dirname, '..');
const REPO = join(BENCHMARKS, '..');

export interface Options {
  /** Check that all cases work. The times are not useful. */
  quick: boolean;
  /** Write the results for the documentation. */
  record: boolean;
}

export function readOptions(): Options {
  const { quick, record } = parseArgs({
    options: {
      quick: { type: 'boolean', default: false },
      record: { type: 'boolean', default: false },
    },
  }).values;
  if (quick && record) throw new Error('--record needs a full run, without --quick');
  if (record) checkCode(REPO);
  return { quick, record };
}

/** The date, the code and the computer of a run. */
export const describeRun = () => ({
  date: new Date().toISOString(),
  commit: currentCommit(REPO),
  // Without the name of the computer or the user, because the repo is public.
  computer: {
    cpu: cpus()[0]?.model ?? 'unknown',
    cores: cpus().length,
    memoryGB: Math.round(totalmem() / 2 ** 30),
    os: `${type()} ${release()} ${arch()}`,
  },
});

/** Writes `<name>.json`, and returns its path in the repo. */
export function writeResults(
  name: string,
  results: { commit: string; [key: string]: unknown },
  { quick, record }: Options,
): string {
  // The benchmark can load the code more than one time, so a change during the run is in the results.
  if (record) checkCode(REPO, results.commit);
  // A quick run keeps the file of the last full run.
  const file = record
    ? join(BENCHMARKS, 'results', `${name}.json`)
    : join(REPO, '.scratch', 'benchmarks', `${name}${quick ? '-quick' : ''}.json`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(results, null, 2)}\n`);
  return relative(REPO, file);
}
