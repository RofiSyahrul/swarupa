/** Read the parts of a Markdown file that the rules need. */
import { posix } from 'node:path';

const FENCE = /^\s*(`{3,}|~{3,})/;
const INLINE_CODE = /`[^`]*`/g;
const LINK = /\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;
/** An address in HTML, or in a list of links at the end of a file. */
const OTHER_LINK = /\b(?:href|src|srcset)="([^"\s]+)"|^\[[^\]]+\]:\s+(\S+)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;

export interface Problem {
  file: string;
  message: string;
}

/** The Markdown files of the repo: the text by path. A path starts at the repo root. */
export type Docs = ReadonlyMap<string, string>;

interface Line {
  line: string;
  /** Also for the lines that start and end a code block. */
  isCode: boolean;
  isFence: boolean;
}

function readLines(markdown: string): Line[] {
  let fence: string | null = null;
  return markdown.split('\n').map((line) => {
    const mark = FENCE.exec(line)?.[1];
    if (!fence) {
      fence = mark ?? null;
      return { line, isCode: mark !== undefined, isFence: mark !== undefined };
    }
    const isEnd = mark?.startsWith(fence) ?? false;
    if (isEnd) fence = null;
    return { line, isCode: true, isFence: isEnd };
  });
}

/** The lines without code blocks and inline code, because a code sample can contain an example link. */
export const proseLines = (markdown: string): string[] =>
  readLines(markdown).map(({ line, isCode }) => (isCode ? '' : line.replace(INLINE_CODE, '')));

/** The lines of the code blocks only. */
export const codeLines = (markdown: string): string[] =>
  readLines(markdown).flatMap(({ line, isCode }) => (isCode ? [line] : []));

/** The text of each code block, without the lines that start and end it. */
export function codeBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  let text: string | null = null;
  for (const { line, isFence } of readLines(markdown)) {
    if (!isFence) {
      if (text !== null) text += `${line}\n`;
    } else if (text === null) {
      text = '';
    } else {
      blocks.push(text);
      text = null;
    }
  }
  return blocks;
}

/** The addresses of all links and images in `markdown`, as they are in the file. */
export const readLinks = (markdown: string): string[] =>
  proseLines(markdown).flatMap((line) =>
    [...line.matchAll(LINK), ...line.matchAll(OTHER_LINK)].map(
      ([, first, second]) => first ?? second ?? '',
    ),
  );

/** The paths that the relative links in `markdown` point to, from the repo root. */
export function linkTargets(file: string, markdown: string): string[] {
  return readLinks(markdown)
    .filter((url) => !EXTERNAL.test(url))
    .map((url) => decodeURI(url.split('#')[0] ?? ''))
    .map((path) => posix.normalize(posix.join(posix.dirname(file), path)));
}
