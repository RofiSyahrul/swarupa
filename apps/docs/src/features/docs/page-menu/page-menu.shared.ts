interface Position {
  /** The distance of each heading from the top of the screen. */
  tops: number[];
  /** The distance of the reading line from the top of the screen. */
  line: number;
  isAtEnd: boolean;
  /** The section in the address, or -1. */
  selected: number;
}

/** The index of the section that the reader reads, or -1 before the first one. */
export function currentSection({ tops, line, isAtEnd, selected }: Position): number {
  const above = tops.findLastIndex((top) => top <= line);
  if (!isAtEnd) return above;
  // The last headings can never come to the line.
  return selected > above ? selected : tops.length - 1;
}
