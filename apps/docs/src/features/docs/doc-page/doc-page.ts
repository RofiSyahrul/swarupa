import type { DocPage } from '#lib/doc-pages.ts';
import { ownPageOf } from '#lib/own-pages.ts';
import { sectionOf } from '#lib/sections.shared.ts';

/** The Markdown plugins leave one of these elements where a component must be. */
const PLACE = new RegExp(
  [
    /<doc-example data-name="(?<name>[^"]+)">(?<title>[\s\S]*?)<\/doc-example>/,
    /<doc-command data-text="(?<command>[^"]+)"><\/doc-command>/,
    /<doc-table>(?<table>[\s\S]*?)<\/doc-table>/,
    /<doc-results data-file="(?<results>[^"]+)"><\/doc-results>/,
  ]
    .map(({ source }) => source)
    .join('|'),
  'g',
);

/**
 * A part of a page: HTML from the Markdown, an example with the HTML of its name, a command, the HTML
 * of a table, or the name of a file with results.
 */
type PagePart =
  | { html: string }
  | { name: string; title: string }
  | { command: string }
  | { table: string }
  | { results: string };

/** The parts of a page in their sequence. A part of HTML can end inside an element, such as a list. */
export function splitPage(html: string): PagePart[] {
  const parts: PagePart[] = [];
  let end = 0;
  for (const { 0: place, groups = {}, index } of html.matchAll(PLACE)) {
    const { name, title = '', command, table, results } = groups;
    parts.push({ html: html.slice(end, index) });
    if (name) parts.push({ name, title });
    if (command) parts.push({ command: decodeURIComponent(command) });
    if (table) parts.push({ table });
    if (results) parts.push({ results });
    end = index + place.length;
  }
  parts.push({ html: html.slice(end) });
  return parts.filter((part) => !('html' in part) || part.html);
}

/** The pages before and after the page at `current`, in the same section. */
export function neighborsOf<Page extends Pick<DocPage, 'path'>>(
  pages: readonly Page[],
  current: string,
) {
  const section = pages.filter(({ path }) => sectionOf(path) === sectionOf(current));
  const index = section.findIndex(({ path }) => path === current);
  return { previous: section[index - 1], next: section[index + 1] };
}

/** The addresses of the CSS for the examples that run on a page. A key of `sheets` is the path of a file. */
export const stylesOf = (parts: PagePart[], sheets: Record<string, string>) =>
  Object.entries(sheets)
    .filter(([path]) =>
      parts.some(
        (part) =>
          'name' in part &&
          !ownPageOf(part.name) &&
          path.endsWith(`/examples/${part.name}/${part.name}.css`),
      ),
    )
    .map(([, address]) => address);
