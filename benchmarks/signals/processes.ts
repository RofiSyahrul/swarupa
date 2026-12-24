import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Result } from './results.ts';

export interface Measurement extends Result {
  /** The median time of the rounds. */
  ms: number;
  pid: number;
}

const MEASURE = join(import.meta.dirname, 'measure.ts');

/** In a new process, so that no other engine or case changes the compiled code or the memory. */
export function measureInProcess(engine: string, name: string, rounds: number): Measurement {
  const output = execFileSync(process.execPath, [MEASURE, engine, name, String(rounds)], {
    encoding: 'utf8',
    // The error of execFileSync() then has the text of the failed process.
    stdio: 'pipe',
  });
  return JSON.parse(output) as Measurement;
}
