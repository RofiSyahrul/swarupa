/** A level needs this number of processes in one run. One alone can be a disturbed process. */
export const LEVEL_PROCESSES = 2;

export function median(numbers: number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const [low = Number.NaN, high = low] = sorted.slice(
    Math.ceil(middle) - 1,
    Math.floor(middle) + 1,
  );
  return (low + high) / 2;
}

/**
 * The low and the high group of the times, if they have two levels. Each group has at least
 * `smallest` times.
 */
export function splitLevels(times: number[], smallest: number): [number[], number[]] | undefined {
  const sorted = [...times].sort((a, b) => a - b);
  let start = 0;
  let gap = 0;
  for (let index = smallest; index <= sorted.length - smallest; index++) {
    const size = (sorted[index] ?? 0) - (sorted[index - 1] ?? 0);
    if (size > gap) [start, gap] = [index, size];
  }
  if (start === 0) return;
  const low = sorted.slice(0, start);
  const high = sorted.slice(start);
  // Without levels, the largest gap is small compared with the distance of the groups.
  if (gap >= (median(high) - median(low)) / 2) return [low, high];
}

/** The sequence of one turn. Each turn starts with another name. */
export function takeTurns(names: string[], turn: number): string[] {
  const start = turn % names.length;
  return [...names.slice(start), ...names.slice(0, start)];
}
