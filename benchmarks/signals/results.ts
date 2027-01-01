import { LEVEL_PROCESSES, median, splitLevels } from '../shared/statistics.ts';

/** What the effects and the reads of one case saw. */
export interface Result {
  sum: number;
  runs: number;
}

/** What the run knows about one process. */
interface ProcessTime {
  /** The median of its rounds. */
  ms: number;
  /** Another program used much of the processor during the turn. */
  isDisturbed: boolean;
}

interface Summary {
  ms: number;
  /** The low and the high time, if the median can move between two levels. */
  levels?: [number, number];
  medians: number[];
}

/** Smaller distances do not change a median enough for a difference in `pnpm bench:compare`. */
const LEVEL_DISTANCE = 0.08;

const timeOf = ({ ms }: ProcessTime) => ms;

/**
 * The result of one engine and case. The levels come only from the undisturbed processes, because
 * two processes that another program made slow look like a level.
 */
export function summarize(all: ProcessTime[]): Summary {
  const medians = all.map(timeOf);
  const undisturbed = all.filter(({ isDisturbed }) => !isDisturbed).map(timeOf);
  const [low, high] = (splitLevels(undisturbed, LEVEL_PROCESSES) ?? []).map(median);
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
