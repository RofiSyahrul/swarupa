/** The rules for the pages in `docs/site/api/`. */
import { posix } from 'node:path';
import { type Docs, type Problem, proseLines, shownExamples } from './markdown.ts';

const API_PAGE = /^docs\/site\/api\/.+\.md$/;
const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;
const CODE_BLOCK = /^```[^\n]*\n([\s\S]*?)^```/gm;
const FIRST_SECTION = /^## /m;
/** A line of a paragraph, and not of a heading, a list, a quote, a table or a code block. */
const PARAGRAPH = /^(?!#|```|[-*|>] |\|)\S/;
const CAPITAL = /[A-Z]/g;

const fileNameOf = (name: string) =>
  `${name.replace(CAPITAL, (letter) => `-${letter.toLowerCase()}`)}.md`;

/** The compulsory parts of the page of a function. `docs/site/` renders them in this sequence. */
function pageProblems(file: string, markdown: string, name: string): string[] {
  const problems: string[] = [];
  const text = markdown.replace(FRONTMATTER, '').trimStart();
  const [title = '', ...afterTitle] = text.split('\n');
  if (title.trimEnd() !== `# \`${name}()\``) {
    problems.push(`the title must be "# \`${name}()\`"`);
  }
  if (!PARAGRAPH.test(afterTitle.find((line) => line.trim()) ?? '')) {
    problems.push('a paragraph must come after the title');
  }

  // The marks of a code block keep their lines, so the indexes of the two texts are equal.
  const lines = proseLines(text);
  const firstSection = lines.findIndex((line) => FIRST_SECTION.test(line));
  const intro = text
    .split('\n')
    .slice(0, firstSection < 0 ? undefined : firstSection)
    .join('\n');
  const code = [...intro.matchAll(CODE_BLOCK)].map(([, block]) => block).join('\n');
  const call = new RegExp(`(?<![\\w.])${name}\\((\\s*\\))?`).exec(code);
  if (!call) {
    problems.push(`a code block with the call ${name}(…) must come before the first "##"`);
  }

  const find = (section: string) => lines.findIndex((line) => line.trimEnd() === `## ${section}`);
  const parameters = find('Parameters');
  const example = find('Example');
  if (parameters < 0 && call && !call[1]) problems.push('"## Parameters" is missing');
  if (example < 0) return [...problems, '"## Example" is missing'];
  if (parameters > example) problems.push('"## Parameters" must come before "## Example"');
  const rest = lines.slice(example + 1);
  const end = rest.findIndex((line) => FIRST_SECTION.test(line));
  if (shownExamples(file, end < 0 ? rest : rest.slice(0, end)).length === 0) {
    problems.push('"## Example" must have a link to a folder in examples/ in its own paragraph');
  }
  return problems;
}

/** `withoutPage` has the functions that wait for their page. The list can only become shorter. */
export function checkApiPages(
  docs: Docs,
  functions: readonly string[],
  withoutPage: readonly string[],
): Problem[] {
  const pages = [...docs.keys()].filter((file) => API_PAGE.test(file)).sort();
  const pagesOf = (name: string) =>
    pages.filter((file) => posix.basename(file) === fileNameOf(name));
  const names = new Set(functions.map(fileNameOf));
  return [
    ...functions
      .filter((name) => pagesOf(name).length === 0 && !withoutPage.includes(name))
      .map((name) => ({
        file: 'docs/site/api/',
        message: `${name}() has no page docs/site/api/<group>/${fileNameOf(name)}`,
      })),
    ...withoutPage
      .filter((name) => !functions.includes(name) || pagesOf(name).length > 0)
      .map((name) => ({
        file: 'scripts/docs-check/main.ts',
        message: `remove "${name}" from the list of functions without a page`,
      })),
    ...pages
      .filter((file) => !names.has(posix.basename(file)))
      .map((file) => ({ file, message: 'swarupa does not export a function for this page' })),
    ...functions.flatMap((name) => {
      const [first, ...others] = pagesOf(name);
      if (!first) return [];
      return [
        ...others.map((file) => ({ file, message: `${name}() also has the page ${first}` })),
        ...pageProblems(first, docs.get(first) ?? '', name).map((message) => ({
          file: first,
          message,
        })),
      ];
    }),
  ];
}
