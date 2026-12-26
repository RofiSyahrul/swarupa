/** Browsers round a position to parts of a pixel. */
export const TOLERANCE = 2;

interface Position {
  /** The distance of each heading from the top of the screen. */
  tops: number[];
  /** The distance of the reading line from the top of the screen. */
  line: number;
  /** The page cannot scroll more. A page that fits on the screen is always at its end. */
  isAtEnd: boolean;
  isScrolled: boolean;
  /** The section in the address, or -1. */
  selected: number;
}

/** The index of the section that the reader reads, or -1 before the first one. */
export function currentSection({ tops, line, isAtEnd, isScrolled, selected }: Position): number {
  const above = tops.findLastIndex((top) => top <= line + TOLERANCE);
  if (!isAtEnd) return above;
  // The last headings can never come to the line.
  const isSelectedVisible = (tops[selected] ?? Number.NEGATIVE_INFINITY) >= line - TOLERANCE;
  if (isSelectedVisible) return selected;
  return isScrolled ? tops.length - 1 : above;
}
