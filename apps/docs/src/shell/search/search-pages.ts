/** Write the pages of the search to a file. The Worker imports it, so it does not read Markdown. */
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import type { AstroIntegration } from 'astro';
import { readDocPages } from '#lib/doc-pages.ts';

const FRONTMATTER = /^---\norder: (\d+)\n---\n/;
const REPO_ROOT = join(import.meta.dirname, '../../../../..');
/** Git ignores this folder. Astro writes its types there too. */
const FILE = join(import.meta.dirname, '../../../.astro/search-pages.json');
const SOURCES = ['docs/site', 'examples'].map((folder) => join(REPO_ROOT, folder));

/** `root` is the folder that has `docs/site/` and `examples/`. */
export function readSearchPages(root: string) {
  const read = (file: string) => readFileSync(join(root, file), 'utf8');
  const find = (pattern: string) =>
    globSync(pattern, { cwd: root }).map((file) => file.replaceAll(sep, '/'));
  const entries = find('docs/site/**/*.md').map((file) => {
    const text = read(file);
    const [frontmatter, order] = FRONTMATTER.exec(text) ?? [];
    if (!frontmatter) throw new Error(`${file} must start with its order`);
    return {
      id: file.slice('docs/site/'.length, -'.md'.length),
      body: text.slice(frontmatter.length),
      data: { order: Number(order) },
    };
  });
  const examples = Object.fromEntries(
    find('examples/*/*.{html,ts,css}')
      .sort()
      .map((file) => [`/${file}`, read(file)]),
  );
  return readDocPages(entries, examples).map(({ path, title, description, headings, text }) => ({
    path,
    title,
    description,
    headings,
    text,
  }));
}

function writeSearchPages() {
  mkdirSync(dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(readSearchPages(REPO_ROOT)));
}

/** `astro sync`, `astro dev` and `astro build` write the file first. A change in `dev` writes it again. */
export const searchPagesFile = (): AstroIntegration => ({
  name: 'search-pages-file',
  hooks: {
    'astro:config:setup': writeSearchPages,
    'astro:server:setup': ({ server, logger }) => {
      server.watcher.add(SOURCES);
      server.watcher.on('all', (_event, path) => {
        if (!SOURCES.some((folder) => path.startsWith(folder))) return;
        try {
          writeSearchPages();
        } catch (error) {
          // The page is not complete while its author writes it.
          logger.warn(String(error));
        }
      });
    },
  },
});
