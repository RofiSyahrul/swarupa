/** The rule for components in the code blocks of `docs/site/`. */
import { codeLines, type Docs, type Problem } from './markdown.ts';

const PAGES = 'docs/site/';
const COMPONENT = /\bdefine(?:<[^(]*>)?\(\s*(['"`])(.+?)\1/g;

/** The components that stay in the text of a page. Issue #102 has the reasons. */
export const TEXT_COMPONENTS: ReadonlyMap<string, readonly string[]> = new Map([
  ['docs/site/api/setup/define.md', ['info-box']],
  ['docs/site/guide/elements.md', ['user-card']],
  // They need a server. `tests/htmx-and-turbo/guide.test.ts` runs this code.
  ['docs/site/guide/htmx-and-turbo.md', ['my-order', 'my-amount', 'my-hint']],
  // It is around all content of a page, and it only joins the two examples of this guide.
  ['docs/site/guide/load-late.md', ['page-content']],
  ['docs/site/guide/shared-values.md', ['theme-box', 'theme-label']],
  ['docs/site/start/getting-started.md', ['save-button']],
]);

const componentsIn = (markdown: string) =>
  new Set([...codeLines(markdown).join('\n').matchAll(COMPONENT)].map(([, , name = '']) => name));

/** A reader cannot use a component that is only code, and no test runs it. */
export function checkComponents(
  docs: Docs,
  exceptions: ReadonlyMap<string, readonly string[]>,
): Problem[] {
  return [
    ...[...docs]
      .filter(([file]) => file.startsWith(PAGES))
      .flatMap(([file, markdown]) =>
        [...componentsIn(markdown)]
          .filter((name) => !exceptions.get(file)?.includes(name))
          .map((name) => ({
            file,
            message: `<${name}> is only code. Make it a folder in examples/`,
          })),
      ),
    ...[...exceptions].flatMap(([file, names]) => {
      const components = componentsIn(docs.get(file) ?? '');
      return names
        .filter((name) => !components.has(name))
        .map((name) => ({
          file,
          message: `has no <${name}> in its code. Delete its exception in components.ts`,
        }));
    }),
  ];
}
