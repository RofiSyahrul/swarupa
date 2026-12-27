/** The rules for full addresses in all Markdown files, and for the README files that users read first. */
import { REPO } from 'swarupa-docs/links';
import { codeBlocks, type Docs, linkTargets, type Problem, readLinks } from './markdown.ts';

/** The address of the site. */
const SITE = 'https://swarupa.sr0f.workers.dev';
/** A file or a folder on `main`. An address with a commit never changes, so it needs no check. */
const REPO_FILE = /^\/(?:blob|tree)\/main\/([^#]+?)\/?(?:#.*)?$/;
const README = /^(?:packages\/[^/]+\/)?README\.md$/;
const EXAMPLE = /^examples\/([^/]+)\/?$/;
/** The lines that load the CSS and the script of an example. */
const LOAD_LINES = /^(?:<(?:link|script) .*\n)+\n/;

interface Repo {
  exists: (path: string) => boolean;
  /** The text of each file in `examples/`. */
  examples: ReadonlyMap<string, string>;
  /** The addresses of the pages that do not come from `docs/site/`. */
  sitePaths: readonly string[];
}

/** The part of `url` after `base`, or null for a different address. */
function pathAfter(base: string, url: string): string | null {
  const path = url.slice(base.length);
  return url.startsWith(base) && (path === '' || path[0] === '/' || path[0] === '#') ? path : null;
}

const repoPath = (url: string) => REPO_FILE.exec(pathAfter(REPO, url) ?? '')?.[1];

function linkProblems(markdown: string, { exists, sitePaths }: Repo): string[] {
  return readLinks(markdown).flatMap((url) => {
    const file = repoPath(url);
    if (file && !exists(file)) return [`link to a missing file: ${file}`];
    const page = pathAfter(SITE, url)?.split('#')[0];
    if (!page || sitePaths.includes(page) || exists(`docs/site${page}.md`)) return [];
    return [`link to a missing page of the site: ${page}`];
  });
}

function readmeProblems(file: string, markdown: string, { examples }: Repo): string[] {
  const relative = linkTargets(file, markdown).filter((path) => path !== file);
  const shown = codeBlocks(markdown);
  const names = [...relative, ...readLinks(markdown).map((url) => repoPath(url) ?? '')].flatMap(
    (path) => EXAMPLE.exec(path)?.[1] ?? [],
  );
  return [
    ...(file.startsWith('packages/')
      ? relative.map((path) => `a relative link does not work on npm: ${path}`)
      : []),
    ...[...new Set(names)]
      .flatMap((name) => [`examples/${name}/index.html`, `examples/${name}/${name}.ts`])
      .filter((path) => !shown.includes((examples.get(path) ?? '').replace(LOAD_LINES, '')))
      .map((path) => `must show the code of ${path}`),
  ];
}

export function checkReadmes(docs: Docs, repo: Repo): Problem[] {
  return [...docs].flatMap(([file, markdown]) =>
    [
      ...linkProblems(markdown, repo),
      ...(README.test(file) ? readmeProblems(file, markdown, repo) : []),
    ].map((message) => ({ file, message })),
  );
}
