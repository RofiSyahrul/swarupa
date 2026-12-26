const STEPS = new Map<string, (index: number, count: number) => number>([
  ['ArrowLeft', (index, count) => (index - 1 + count) % count],
  ['ArrowRight', (index, count) => (index + 1) % count],
  ['Home', () => 0],
  ['End', (_, count) => count - 1],
]);

/** The tab that a key selects, or undefined for another key. */
export const tabAfter = (key: string, index: number, count: number) =>
  STEPS.get(key)?.(index, count);
