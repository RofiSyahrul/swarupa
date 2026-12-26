/** The rules for the folders in `examples/`. */
import { type Docs, type Problem, proseLines, shownExamples } from './markdown.ts';

const EXAMPLE_FILE = /^examples\/([^/]+)\/(.+)$/;
const PAGES = 'docs/site/';

const testOf = (name: string) => `apps/docs/e2e/examples/${name}.test.ts`;

/** `files` has the paths of the examples and of their browser tests. */
export function checkExamples(docs: Docs, files: readonly string[]): Problem[] {
  const examples = Map.groupBy(
    files.flatMap((path) => {
      const [, name = '', file = ''] = EXAMPLE_FILE.exec(path) ?? [];
      return file ? [{ path, name, file }] : [];
    }),
    ({ name }) => name,
  );
  const shown = [...docs]
    .filter(([file]) => file.startsWith(PAGES))
    .map(([file, markdown]) => ({ file, names: shownExamples(file, proseLines(markdown)) }));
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
