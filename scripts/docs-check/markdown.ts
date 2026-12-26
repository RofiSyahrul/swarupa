/** Read the parts of a Markdown file that the rules need. */
import { posix } from 'node:path';

const FENCE = /^\s*(`{3,}|~{3,})/;
const INLINE_CODE = /`[^`]*`/g;
const LINK = /\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;
const ONLY_LINK = /^\[[^\]]*\]\([^)]*\)\s*$/;
const EXAMPLE = /^examples\/([^/]+)\/?$/;

export interface Problem {
  file: string;
  message: string;
}

/** The Markdown files of the repo: the text by path. A path starts at the repo root. */
export type Docs = ReadonlyMap<string, string>;

/** The lines without code blocks and inline code, because a code sample can contain an example link. */
export function proseLines(markdown: string): string[] {
  let fence: string | null = null;
  return markdown.split('\n').map((line) => {
    const mark = FENCE.exec(line)?.[1];
    if (mark && !fence) {
      fence = mark;
      return '';
    }
    if (fence) {
      if (mark?.startsWith(fence)) fence = null;
      return '';
    }
    return line.replace(INLINE_CODE, '');
  });
}

/** The paths that the relative links in `markdown` point to, from the repo root. */
export function linkTargets(file: string, markdown: string): string[] {
  return proseLines(markdown)
    .flatMap((line) => [...line.matchAll(LINK)].map((match) => match[1] ?? ''))
    .filter((url) => !EXTERNAL.test(url))
    .map((url) => decodeURI(url.split('#')[0] ?? ''))
    .map((path) => posix.normalize(posix.join(posix.dirname(file), path)));
}

/** The names of the examples that a page shows. Each one is a link in its own paragraph. */
export function shownExamples(file: string, lines: string[]): string[] {
  return lines
    .filter((line, index) => ONLY_LINK.test(line) && !lines[index - 1] && !lines[index + 1])
    .flatMap((line) => linkTargets(file, line))
    .flatMap((target) => EXAMPLE.exec(target)?.[1] ?? []);
}
