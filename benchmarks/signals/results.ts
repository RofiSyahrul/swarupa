/** What the effects and the reads of one case saw. */
export interface Result {
  sum: number;
  runs: number;
}

export function median(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const [low = Number.NaN, high = low] = sorted.slice(
    Math.ceil(middle) - 1,
    Math.floor(middle) + 1,
  );
  return (low + high) / 2;
}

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
