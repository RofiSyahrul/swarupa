export function median(numbers: number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const [low = Number.NaN, high = low] = sorted.slice(
    Math.ceil(middle) - 1,
    Math.floor(middle) + 1,
  );
  return (low + high) / 2;
}

/** The sequence of one turn. Each turn starts with another name. */
export function takeTurns(names: string[], turn: number): string[] {
  const start = turn % names.length;
  return [...names.slice(start), ...names.slice(0, start)];
}
