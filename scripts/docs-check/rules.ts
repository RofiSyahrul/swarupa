/** The rules for specs, ADRs and links in Markdown files. `docs/agents/specs.md` explains them. */
import { posix } from 'node:path';

const FENCE = /^\s*(`{3,}|~{3,})/;
const INLINE_CODE = /`[^`]*`/g;
const LINK = /\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;
const HEADING = /^## (.+?)\s*$/;
const SPEC_NAME = /^\d{8}-(\d+(?:-\d+)*)-[a-z][a-z0-9]*(?:-[a-z0-9]+){1,4}\.md$/;
const ADR_NAME = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const STATUS = /^\*\*Status:\*\* (?:planned|implemented)\b/m;
const NUMBERED = /^\d+\. /;
const TOP_LEVEL_ITEM = /^- /;
const OWNER = /→ (?:\[?#\d+\]?(?:\([^)]*\))?|not planned)$/;
const SUPERSEDES = /^\*\*Supersedes:\*\* .*$/m;
const SUPERSEDED_BY = /^> \*\*Superseded(?: in part)? by .*$/m;

export interface Problem {
  file: string;
  message: string;
}

/** The Markdown files of the repo: the text by path. A path starts at the repo root. */
export type Docs = ReadonlyMap<string, string>;

/** The lines without code blocks and inline code, because a code sample can contain an example link. */
function proseLines(markdown: string): string[] {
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
function linkTargets(file: string, markdown: string): string[] {
  return proseLines(markdown)
    .flatMap((line) => [...line.matchAll(LINK)].map((match) => match[1] ?? ''))
    .filter((url) => !EXTERNAL.test(url))
    .map((url) => decodeURI(url.split('#')[0] ?? ''))
    .map((path) => posix.normalize(posix.join(posix.dirname(file), path)));
}

function checkLinks(docs: Docs, exists: (path: string) => boolean): Problem[] {
  return [...docs].flatMap(([file, markdown]) =>
    linkTargets(file, markdown)
      .filter((target) => !exists(target))
      .map((target) => ({ file, message: `link to a missing file: ${target}` })),
  );
}

/** The lines of the section `## title`, or null if the section is missing. */
function section(markdown: string, title: string): string[] | null {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => HEADING.exec(line)?.[1] === title);
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => HEADING.test(line));
  return end < 0 ? rest : rest.slice(0, end);
}

function specProblems(file: string, markdown: string, docs: Docs): string[] {
  const problems: string[] = [];
  if (!SPEC_NAME.test(posix.basename(file))) {
    problems.push('the name must be YYYYMMDD-<issue>-<words>.md, with 2 to 5 words');
  }
  if (!STATUS.test(markdown)) problems.push('the status must be "planned" or "implemented"');

  const decisions = section(markdown, 'Decisions');
  if (!decisions?.some((line) => NUMBERED.test(line))) {
    problems.push('"## Decisions" must have a numbered list');
  }
  const outOfScope = section(markdown, 'Out of scope');
  if (!outOfScope) problems.push('"## Out of scope" is missing');
  for (const item of outOfScope?.filter((line) => TOP_LEVEL_ITEM.test(line)) ?? []) {
    if (!OWNER.test(item.trimEnd())) {
      problems.push(`an item out of scope must end with "→ #N" or "→ not planned": ${item}`);
    }
  }
  if (!section(markdown, 'Checks')) problems.push('"## Checks" is missing');

  const supersedes = SUPERSEDES.exec(markdown)?.[0];
  for (const older of supersedes ? linkTargets(file, supersedes) : []) {
    const pointer = SUPERSEDED_BY.exec(docs.get(older) ?? '')?.[0] ?? '';
    if (!linkTargets(older, pointer).includes(file)) {
      problems.push(`${older} must have a "Superseded by" line that links back`);
    }
  }
  return problems;
}

/** Two files must not have the same id. */
function checkUnique(files: string[], idsOf: (name: string) => string[] | undefined): Problem[] {
  const firstWith = new Map<string, string>();
  return files.flatMap((file) => {
    return (idsOf(posix.basename(file)) ?? []).flatMap((id) => {
      const first = firstWith.get(id);
      if (first) return [{ file, message: `has the same number as ${first}` }];
      firstWith.set(id, file);
      return [];
    });
  });
}

export function checkDocs(docs: Docs, exists: (path: string) => boolean): Problem[] {
  const inFolder = (folder: string) =>
    [...docs.keys()].filter((file) => posix.dirname(file) === folder).sort();
  const specs = inFolder('docs/specs');
  const adrs = inFolder('docs/adr');
  return [
    ...checkLinks(docs, exists),
    ...specs.flatMap((file) =>
      specProblems(file, docs.get(file) ?? '', docs).map((message) => ({ file, message })),
    ),
    ...checkUnique(specs, (name) => SPEC_NAME.exec(name)?.[1]?.split('-')),
    ...adrs
      .filter((file) => !ADR_NAME.test(posix.basename(file)))
      .map((file) => ({ file, message: 'the name must be NNNN-<words>.md' })),
    ...checkUnique(adrs, (name) => ADR_NAME.exec(name)?.slice(1)),
  ];
}
