/** The rules for the pages in `docs/site/api/`. */
import { posix } from 'node:path';
import { readExampleNames } from '../../apps/docs/src/features/docs/markdown.ts';
import { type Docs, type Problem, proseLines } from './markdown.ts';

const API = 'docs/site/api/';
const API_PAGE = /^docs\/site\/api\/[^/]+\/[^/]+\.md$/;
const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;
const CODE_BLOCK = /^```[^\n]*\n([\s\S]*?)^```/gm;
const FIRST_SECTION = /^## /m;
/** A line of a paragraph, and not of a heading, a list, a quote, a table or a code block. */
const PARAGRAPH = /^(?!#|```|[-*|>] |\|)\S/;
const CAPITAL = /[A-Z]/g;

const fileNameOf = (name: string) =>
  `${name.replace(CAPITAL, (letter) => `-${letter.toLowerCase()}`)}.md`;

/** The compulsory parts of the page of a function. `docs/site/` renders them in this sequence. */
async function pageProblems(file: string, markdown: string, name: string): Promise<string[]> {
  const problems: string[] = [];
  const text = markdown.replace(FRONTMATTER, '').trimStart();
  const [title = '', ...afterTitle] = text.split('\n');
  if (title.trimEnd() !== `# \`${name}()\``) {
    problems.push(`the title must be "# \`${name}()\`"`);
  }
  if (!PARAGRAPH.test(afterTitle.find((line) => line.trim()) ?? '')) {
    problems.push('a paragraph must come after the title');
  }

  // These lines are empty in a code block, but their number is the same as in `text`.
  const lines = proseLines(text);
  const firstSection = lines.findIndex((line) => FIRST_SECTION.test(line));
  const intro = text
    .split('\n')
    .slice(0, firstSection < 0 ? undefined : firstSection)
    .join('\n');
  const code = [...intro.matchAll(CODE_BLOCK)].map(([, block]) => block).join('\n');
  const calls = [...code.matchAll(new RegExp(`(?<![\\w.])${name}(?:<[^(]*>)?\\((\\s*\\))?`, 'g'))];
  if (calls.length === 0) {
    problems.push(`a code block with the call ${name}(…) must come before the first "##"`);
  }

  const find = (section: string) => lines.findIndex((line) => line.trimEnd() === `## ${section}`);
  const parameters = find('Parameters');
  const example = find('Example');
  if (parameters < 0 && calls.some(([, end]) => !end)) problems.push('"## Parameters" is missing');
  if (example < 0) return [...problems, '"## Example" is missing'];
  if (parameters > example) problems.push('"## Parameters" must come before "## Example"');
  const next = lines.findIndex((line, index) => index > example && FIRST_SECTION.test(line));
  const section = text.split('\n').slice(example, next < 0 ? undefined : next);
  if ((await readExampleNames(file, section.join('\n'))).length === 0) {
    problems.push('"## Example" must have a link to a folder in examples/ in its own paragraph');
  }
  return problems;
}

/** `withoutPage` has the functions that wait for their page. The list can only become shorter. */
export async function checkApiPages(
  docs: Docs,
  functions: readonly string[],
  withoutPage: readonly string[],
): Promise<Problem[]> {
  const all = [...docs.keys()].filter((file) => file.startsWith(API)).sort();
  const pages = all.filter((file) => API_PAGE.test(file));
  const pagesOf = (name: string) =>
    pages.filter((file) => posix.basename(file) === fileNameOf(name));
  const names = new Set(functions.map(fileNameOf));
  const problemsOfPages = await Promise.all(
    functions.map(async (name) => {
      const [first, ...others] = pagesOf(name);
      if (!first) return [];
      const problems = await pageProblems(first, docs.get(first) ?? '', name);
      return [
        ...others.map((file) => ({ file, message: `${name}() also has the page ${first}` })),
        ...problems.map((message) => ({ file: first, message })),
      ];
    }),
  );
  return [
    ...all
      .filter((file) => !API_PAGE.test(file))
      .map((file) => ({ file, message: 'an API page must be docs/site/api/<group>/<name>.md' })),
    ...functions
      .filter((name) => pagesOf(name).length === 0 && !withoutPage.includes(name))
      .map((name) => ({
        file: API,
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
    ...problemsOfPages.flat(),
  ];
}
