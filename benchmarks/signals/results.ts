import { LEVEL_PROCESSES, median, splitLevels } from '../shared/statistics.ts';

/** What the effects and the reads of one case saw. */
export interface Result {
  sum: number;
  runs: number;
}

interface Summary {
  ms: number;
  /** The low and the high time, if the median can move between two levels. */
  levels?: [number, number];
  medians: number[];
}

/** Smaller distances do not change a median enough for a difference in `pnpm bench:compare`. */
const LEVEL_DISTANCE = 0.08;

/** The result of one engine and case, from the median of each process. */
export function summarize(medians: number[]): Summary {
  const [low, high] = (splitLevels(medians, LEVEL_PROCESSES) ?? []).map(median);
  const hasLevels = low !== undefined && high !== undefined && high > low * (1 + LEVEL_DISTANCE);
  return { ms: median(medians), ...(hasLevels && { levels: [low, high] }), medians };
}

export const describeSummary = ({ ms, levels }: Summary): string =>
  [ms.toFixed(3), levels && `(${levels.map((level) => level.toFixed(3)).join(' or ')})`]
    .filter(Boolean)
    .join(' ');

/** Throws if the engines did not calculate the same, or did nothing. */
export function checkResults(name: string, results: (Result & { engine: string })[]): void {
  const [first] = results;
  const isEqual = results.every(({ sum, runs }) => sum === first?.sum && runs === first.runs);
  if (first?.runs && isEqual) return;
  throw new Error(
    [
      `The engines must calculate the same results in "${name}":`,
      ...results.map(({ engine, sum, runs }) => `  ${engine}: sum ${sum}, ${runs} runs`),
    ].join('\n'),
  );
}
