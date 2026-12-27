/** Read the parts of a Markdown file that the rules need. */
import { posix } from 'node:path';

const FENCE = /^\s*(`{3,}|~{3,})/;
const CODE_BLOCK = /^```.*\n([\s\S]*?)^```$/gm;
const INLINE_CODE = /`[^`]*`/g;
const LINK = /\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;

export interface Problem {
  file: string;
  message: string;
}

/** The Markdown files of the repo: the text by path. A path starts at the repo root. */
export type Docs = ReadonlyMap<string, string>;

/** The lines of a Markdown file. The lines that start and end a code block are a part of it. */
function readLines(markdown: string): { line: string; isCode: boolean }[] {
  let fence: string | null = null;
  return markdown.split('\n').map((line) => {
    const mark = FENCE.exec(line)?.[1];
    if (!fence) {
      fence = mark ?? null;
      return { line, isCode: mark !== undefined };
    }
    if (mark?.startsWith(fence)) fence = null;
    return { line, isCode: true };
  });
}

/** The lines without code blocks and inline code, because a code sample can contain an example link. */
export const proseLines = (markdown: string): string[] =>
  readLines(markdown).map(({ line, isCode }) => (isCode ? '' : line.replace(INLINE_CODE, '')));

/** The lines of the code blocks only. */
export const codeLines = (markdown: string): string[] =>
  readLines(markdown).flatMap(({ line, isCode }) => (isCode ? [line] : []));

/** The text of each code block, without the lines that start and end it. */
export const codeBlocks = (markdown: string): string[] =>
  [...markdown.matchAll(CODE_BLOCK)].map(([, text = '']) => text);

/** The addresses of all links in `markdown`, as they are in the file. */
export const readLinks = (markdown: string): string[] =>
  proseLines(markdown).flatMap((line) => [...line.matchAll(LINK)].map((match) => match[1] ?? ''));

/** The paths that the relative links in `markdown` point to, from the repo root. */
export function linkTargets(file: string, markdown: string): string[] {
  return readLinks(markdown)
    .filter((url) => !EXTERNAL.test(url))
    .map((url) => decodeURI(url.split('#')[0] ?? ''))
    .map((path) => posix.normalize(posix.join(posix.dirname(file), path)));
}
