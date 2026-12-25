import type { DocPage } from '#lib/doc-pages.ts';

type SearchedPage = Pick<DocPage, 'path' | 'title' | 'description' | 'headings' | 'text'>;

export interface SearchResult {
  path: string;
  title: string;
  excerpt: string;
}

const SPACES = /\s+/;
/** The number of characters before and after the match. */
const BEFORE = 50;
const AFTER = 90;

/** The words around the first match, or the description if the text has none. */
function excerptOf({ description, text }: SearchedPage, words: string[]): string {
  const lower = text.toLowerCase();
  const matches = words.map((word) => lower.indexOf(word)).filter((index) => index >= 0);
  if (matches.length === 0) return description;
  const match = Math.min(...matches);
  // The excerpt starts and ends at a space, so it has only full words.
  const start = match > BEFORE ? text.indexOf(' ', match - BEFORE) + 1 : 0;
  const end = text.length > match + AFTER ? text.lastIndexOf(' ', match + AFTER) : text.length;
  if (start > match || end <= match) return description;
  return `${start > 0 ? '… ' : ''}${text.slice(start, end)}${end < text.length ? ' …' : ''}`;
}

/** The pages that have each word of `query`, with the best match first. */
export function searchPages(pages: SearchedPage[], query: string): SearchResult[] {
  const words = query.toLowerCase().split(SPACES).filter(Boolean);
  if (words.length === 0) return [];
  return pages
    .map((page) => {
      const places = [page.text, page.headings.join(' '), page.title].map((place) =>
        place.toLowerCase(),
      );
      // The title counts most: 3, 2, 1, or 0 for a word that is missing.
      const scores = words.map((word) => places.findLastIndex((place) => place.includes(word)) + 1);
      return { page, scores };
    })
    .filter(({ scores }) => scores.every((score) => score > 0))
    .map(({ page, scores }) => ({ page, score: scores.reduce((sum, score) => sum + score, 0) }))
    .sort((a, b) => b.score - a.score)
    .map(({ page }) => ({
      path: page.path,
      title: page.title,
      excerpt: excerptOf(page, words),
    }));
}
