/** The rules for the folders in `examples/`. */
import { readExampleNames } from '../../apps/docs/src/features/docs/markdown.ts';
import type { Docs, Problem } from './markdown.ts';

const EXAMPLE_FILE = /^examples\/([^/]+)\/(.+)$/;
const PAGES = 'docs/site/';

const testOf = (name: string) => `apps/docs/e2e/examples/${name}.test.ts`;

/** `files` has the paths of the examples and of their browser tests. */
export async function checkExamples(docs: Docs, files: readonly string[]): Promise<Problem[]> {
  const examples = Map.groupBy(
    files.flatMap((path) => {
      const [, name = '', file = ''] = EXAMPLE_FILE.exec(path) ?? [];
      return file ? [{ path, name, file }] : [];
    }),
    ({ name }) => name,
  );
  const shown = await Promise.all(
    [...docs]
      .filter(([file]) => file.startsWith(PAGES))
      .map(async ([file, markdown]) => ({ file, names: await readExampleNames(file, markdown) })),
  );
  const onPages = new Set(shown.flatMap(({ names }) => names));

  return [
    ...[...examples].flatMap(([name, own]) => {
      const folder = `examples/${name}`;
      const known = ['index.html', `${name}.ts`, `${name}.css`];
      const needed = [`${folder}/index.html`, `${folder}/${name}.ts`, testOf(name)];
      return [
        ...own
          .filter(({ file }) => !known.includes(file))
          .map(({ path }) => ({ file: path, message: `an example has only ${known.join(', ')}` })),
        ...needed
          .filter((path) => !files.includes(path))
          .map((path) => ({ file: folder, message: `${path} is missing` })),
        ...(onPages.has(name) ? [] : [{ file: folder, message: 'no page shows this example' }]),
      ];
    }),
    ...shown.flatMap(({ file, names }) =>
      [...new Set(names.filter((name, index) => names.indexOf(name) !== index))].map((name) => ({
        file,
        message: `shows examples/${name} more than one time`,
      })),
    ),
  ];
}
