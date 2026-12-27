import enhancers from 'swarupa-benchmarks/results/enhancers.json';
import signals from 'swarupa-benchmarks/results/signals.json';
import type { ResultFile } from './benchmark-results.ts';

/** The files in `benchmarks/results/` that the documentation shows, without `.json`. */
export const RESULT_FILES = new Map<string, ResultFile>([
  ['enhancers', enhancers],
  ['signals', signals],
]);
