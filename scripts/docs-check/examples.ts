/** The rules for the folders in `examples/`. */
import { readExampleNames } from 'swarupa-docs/markdown';
import { type Docs, linkTargets, type Problem } from './markdown.ts';

const EXAMPLE_FILE = /^examples\/([^/]+)\/(.+)$/;
const SCRIPT = /^[^/]+\.ts$/;
const END_SLASH = /\/$/;
const PAGES = 'docs/site/';

const testOf = (name: string) => `apps/docs/e2e/examples/${name}.test.ts`;

/** The files that an example can have, the ones that it needs, and the start of its markup. */
function partsOf(name: string, own: string[]) {
  if (own.includes(`${name}.astro`)) {
    const needed = [`${name}.astro`, `${name}.client.ts`];
    const isKnown = (file: string) => needed.includes(file) || SCRIPT.test(file);
    return {
      needed,
      isKnown,
      rule: 'an example with an Astro component has only .ts files next to it',
    };
  }
  const needed = ['index.html', `${name}.ts`];
  return {
    needed,
    isKnown: (file: string) => file === 'index.html' || file === `${name}.css` || SCRIPT.test(file),
    rule: `an example has only index.html, ${name}.css and .ts files`,
    start: [
      ...(own.includes(`${name}.css`) ? [`<link rel="stylesheet" href="./${name}.css" />`] : []),
      `<script type="module" src="./${name}.ts"></script>`,
    ].join('\n'),
  };
}

/**
 * `files` has the text of each file in `examples/`, and of the browser tests. `demos` has the names of
 * the examples that a demo page runs.
 */
export async function checkExamples(
  docs: Docs,
  files: ReadonlyMap<string, string>,
  demos: readonly string[],
): Promise<Problem[]> {
  const examples = Map.groupBy(
    [...files.keys()].flatMap((path) => {
      const [, name = '', file = ''] = EXAMPLE_FILE.exec(path) ?? [];
      return file ? [{ name, file }] : [];
    }),
    ({ name }) => name,
  );
  const isAstro = (name: string) => files.has(`examples/${name}/${name}.astro`);
  const needsLink = (name: string) => isAstro(name) || demos.includes(name);
  const pages = await Promise.all(
    [...docs]
      .filter(([file]) => file.startsWith(PAGES))
      .map(async ([file, markdown]) => ({
        file,
        names: await readExampleNames(file, markdown),
        links: linkTargets(file, markdown).map((path) => path.replace(END_SLASH, '')),
      })),
  );

  const problemsOf = (name: string, own: string[]): Problem[] => {
    const folder = `examples/${name}`;
    const { needed, isKnown, rule, start } = partsOf(name, own);
    const paths = [...needed.map((file) => `${folder}/${file}`), testOf(name)];
    const markup = files.get(`${folder}/index.html`);
    const isOnPage = needsLink(name)
      ? pages.some(({ links }) => links.includes(folder))
      : pages.some(({ names }) => names.includes(name));
    return [
      ...own
        .filter((file) => !isKnown(file))
        .map((file) => ({ file: `${folder}/${file}`, message: rule })),
      // The page shows each script, so a script that does not run would confuse the reader.
      ...own
        .filter((file) => start && isKnown(file) && SCRIPT.test(file) && !needed.includes(file))
        .filter(
          (file) => !own.some((other) => files.get(`${folder}/${other}`)?.includes(`'./${file}'`)),
        )
        .map((file) => ({
          file: `${folder}/${file}`,
          message: 'no script of the example imports this file',
        })),
      ...paths
        .filter((path) => !files.has(path))
        .map((path) => ({ file: folder, message: `${path} is missing` })),
      ...(start && markup !== undefined && !markup.startsWith(`${start}\n\n`)
        ? [{ file: `${folder}/index.html`, message: `must start with these lines:\n${start}` }]
        : []),
      ...(isOnPage
        ? []
        : [
            {
              file: folder,
              message: `no page ${needsLink(name) ? 'links to' : 'shows'} this example`,
            },
          ]),
    ];
  };

  return [
    ...[...examples].flatMap(([name, own]) =>
      problemsOf(
        name,
        own.map(({ file }) => file),
      ),
    ),
    ...pages.flatMap(({ file, names }) => [
      ...[...new Set(names.filter((name, index) => names.indexOf(name) !== index))].map((name) => ({
        file,
        message: `shows examples/${name} more than one time`,
      })),
      ...names.filter(needsLink).map((name) => ({
        file,
        message: `cannot run examples/${name}, because ${isAstro(name) ? 'it is an Astro component' : 'a demo runs it'}. Put the link in a sentence`,
      })),
    ]),
  ];
}
