/** Write the pages for the search to a file. The Worker imports it, so it does not read Markdown. */
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import type { Loader } from 'astro/loaders';
import { type DocEntry, readDocPages } from '#lib/doc-pages.ts';

const EXAMPLE_FILE = /\.(?:html|ts|css)$/;

/** A key has the form `/examples/<name>/<file>`. */
const readExamples = (folder: string) =>
  Object.fromEntries(
    globSync('*/*.{html,ts,css}', { cwd: folder })
      .sort()
      .map((file) => [
        `/examples/${file.replaceAll(sep, '/')}`,
        readFileSync(join(folder, file), 'utf8'),
      ]),
  );

/** A new file replaces the old one in one step, because `astro dev` can read it at each moment. */
function replaceFile(file: string, text: string) {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.new`, text);
  renameSync(`${file}.new`, file);
}

/** The loader of the pages, which also writes `file`. `examples` is the folder of the examples. */
export const withSearchFile = (
  pages: Loader,
  { file, examples }: { file: string; examples: string },
): Loader => ({
  name: 'pages-with-search-file',
  load: async (context) => {
    const { store, watcher, logger } = context;
    const write = () => {
      const entries = store.values() as unknown as DocEntry[];
      replaceFile(file, JSON.stringify(readDocPages(entries, readExamples(examples))));
    };
    if (!watcher) {
      await pages.load(context);
      write();
      return;
    }

    let isWaiting = false;
    const writeSoon = () => {
      if (isWaiting) return;
      isWaiting = true;
      setImmediate(() => {
        isWaiting = false;
        try {
          write();
        } catch (error) {
          // The page is not complete while its author writes it.
          logger.warn(String(error));
        }
      });
    };
    // In `dev`, the loader keeps the store equal to the files.
    const followed: typeof store = {
      ...store,
      set: (entry) => {
        writeSoon();
        return store.set(entry);
      },
      delete: (id) => {
        writeSoon();
        store.delete(id);
      },
    };
    await pages.load({ ...context, store: followed });
    writeSoon();
    watcher.add(examples);
    watcher.on('all', (_event, path) => {
      if (path.startsWith(examples + sep) && EXAMPLE_FILE.test(path)) writeSoon();
    });
  },
});
