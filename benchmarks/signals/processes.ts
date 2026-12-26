import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Result } from './results.ts';
import type { Rounds } from './rounds.ts';

export interface Measurement extends Result {
  /** The median time of the rounds after the warm-up. */
  ms: number;
  pid: number;
}

const MEASURE = join(import.meta.dirname, 'measure.ts');

/** In a new process, so that no other engine or case changes the compiled code or the memory. */
export function measureInProcess(
  engine: string,
  name: string,
  { warmUp, rounds }: Rounds,
): Measurement {
  const args = [MEASURE, engine, name, String(warmUp), String(rounds)];
  const output = execFileSync(process.execPath, args, {
    encoding: 'utf8',
    // The error of execFileSync() then has the text of the failed process.
    stdio: 'pipe',
  });
  return JSON.parse(output) as Measurement;
}
