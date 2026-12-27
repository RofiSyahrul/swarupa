/** The rules for full addresses in all Markdown files, and for the README files that users read first. */
import { REPO, SITE } from 'swarupa-docs/links';
import { codeBlocks, type Docs, type Problem, readLinks } from './markdown.ts';

/** A file or a folder on `main`. An address with a commit never changes, so it needs no check. */
const REPO_FILE = /^\/(?:blob|raw|tree)\/main\/([^?#]+?)\/?(?:[?#].*)?$/;
const PACKAGE_README = /^packages\/[^/]+\/README\.md$/;
/** npm shows a link to a heading and a full address correctly. */
const WORKS_ON_NPM = /^(?:#|[a-z][a-z0-9+.-]*:)/i;
/** The lines that load the CSS and the script of an example. */
const LOAD_LINES = /^(?:<(?:link|script) .*\n)+\n/;

interface Repo {
  exists: (path: string) => boolean;
  /** The text of each file in `examples/`. */
  examples: ReadonlyMap<string, string>;
  /** The addresses of the pages that do not come from `docs/site/`. */
  sitePaths: readonly string[];
  /** The name of the example that a README shows, by the path of the README. */
  shown: ReadonlyMap<string, string>;
}

/** The part of `url` after `base`, or null for a different address. */
function pathAfter(base: string, url: string): string | null {
  const path = url.slice(base.length);
  return url.startsWith(base) && (path === '' || path[0] === '/' || path[0] === '#') ? path : null;
}

function linkProblems(markdown: string, { exists, sitePaths }: Repo): string[] {
  return readLinks(markdown).flatMap((url) => {
    const file = REPO_FILE.exec(pathAfter(REPO, url) ?? '')?.[1];
    if (file && !exists(decodeURI(file))) return [`link to a missing file: ${file}`];
    const page = pathAfter(SITE, url)?.split('#')[0];
    if (!page || sitePaths.includes(page) || exists(`docs/site${page}.md`)) return [];
    return [`link to an address that is not a page of the site: ${page}`];
  });
}

function exampleProblems(markdown: string, name: string, { examples }: Repo): string[] {
  const blocks = codeBlocks(markdown);
  return [`examples/${name}/index.html`, `examples/${name}/${name}.ts`].flatMap((path) => {
    const code = examples.get(path)?.replace(LOAD_LINES, '');
    if (code === undefined) return [`shows a missing example: ${path}`];
    return blocks.includes(code) ? [] : [`must show the code of ${path}`];
  });
}

export function checkReadmes(docs: Docs, repo: Repo): Problem[] {
  return [...docs].flatMap(([file, markdown]) => {
    const example = repo.shown.get(file);
    const relative = PACKAGE_README.test(file)
      ? readLinks(markdown).filter((url) => !WORKS_ON_NPM.test(url))
      : [];
    return [
      ...linkProblems(markdown, repo),
      ...relative.map((url) => `a relative link does not work on npm: ${url}`),
      ...(example ? exampleProblems(markdown, example, repo) : []),
    ].map((message) => ({ file, message }));
  });
}
