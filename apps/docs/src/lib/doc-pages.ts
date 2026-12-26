/** Read the pages of the documentation from their Markdown. */

const CODE_BLOCK = /(^```[\s\S]*?^```)/m;
const FENCE_LINES = /^```.*$/gm;
const TITLE = /^\s*# (.+)$/m;
const HEADING = /^##+ (.+)$/gm;
const FIRST_PARAGRAPH = /^\s*# .+\n\s*\n(?!#|```|[-*|>] |\|)([\s\S]+?)(?:\n\s*\n|\s*$)/;
const LINK = /\[([^\]]*)\]\([^)]*\)/g;
/** A link to an example in its own paragraph. The page shows the files of the example there. */
const EXAMPLE =
  /(?<=\n\s*\n|\n#+ .*\n)\[[^\]]*\]\([./]*\/examples\/([a-z0-9-]+)\/?\)(?=\s*\n\s*\n|\n#|\s*$)/g;
const LINE_MARKS = /^\s*(?:#+|[-*]|\d+\.|>) /gm;
const INLINE_MARKS = /[`*]/g;
const SPACE = /\s+/g;

/** The main menu. The folders are the groups of the section menu, in this sequence. */
export const SECTIONS = [
  { name: 'Guide', path: '/start/getting-started', folders: ['start', 'guide', 'more'] },
  {
    name: 'API',
    path: '/api/setup/define',
    folders: ['api/setup', 'api/signals', 'api/page', 'api/shared-values'],
  },
];

const FOLDERS = SECTIONS.flatMap(({ folders }) => folders);

/** An entry of the content collection. Its `id` is the path of the file in `docs/site/`, without `.md`. */
export interface DocEntry {
  id: string;
  body?: string;
  data: { order: number };
}

export interface DocPage {
  id: string;
  path: string;
  folder: string;
  order: number;
  title: string;
  description: string;
  headings: string[];
  /** All words of the page after the title. */
  text: string;
}

const folderOf = (id: string) => id.slice(0, id.lastIndexOf('/'));

/** The entry of the main menu for an address, or undefined for a page outside the documentation. */
export const sectionOf = (path: string) =>
  SECTIONS.find(({ folders }) => folders.includes(folderOf(path.slice(1))));

function plainText(markdown: string): string {
  return markdown
    .split(CODE_BLOCK)
    .map((part) =>
      part.startsWith('```')
        ? part.replace(FENCE_LINES, '')
        : part.replace(LINK, '$1').replace(LINE_MARKS, '').replace(INLINE_MARKS, ''),
    )
    .join(' ')
    .replace(SPACE, ' ')
    .trim();
}

/** Adds the files of each example after its link, as code blocks. */
const withExamples = (markdown: string, sources: Record<string, string>) =>
  markdown
    .split(CODE_BLOCK)
    .map((part) =>
      part.startsWith('```')
        ? part
        : part.replace(EXAMPLE, (link, name: string) => {
            const files = Object.keys(sources).filter((path) =>
              path.includes(`/examples/${name}/`),
            );
            return [link, ...files.map((path) => `\`\`\`\n${sources[path]}\`\`\``)].join('\n\n');
          }),
    )
    .join('');

function readDocPage({ id, body = '', data }: DocEntry, sources: Record<string, string>): DocPage {
  const folder = folderOf(id);
  const title = TITLE.exec(body)?.[1];
  const description = FIRST_PARAGRAPH.exec(body)?.[1];
  if (!FOLDERS.includes(folder)) throw new Error(`${id}.md: add its folder to SECTIONS`);
  if (!title || !description) throw new Error(`${id}.md needs a "# title", then a paragraph`);
  const prose = body.split(CODE_BLOCK).filter((part) => !part.startsWith('```'));
  return {
    id,
    path: `/${id}`,
    folder,
    order: data.order,
    title: plainText(title),
    description: plainText(description),
    headings: [...prose.join('\n').matchAll(HEADING)].map(([, text = '']) => plainText(text)),
    text: plainText(withExamples(body.replace(TITLE, ''), sources)),
  };
}

/** The pages in the sequence of the menu. `sources` has the files of the examples, for the search. */
export function readDocPages(entries: DocEntry[], sources: Record<string, string> = {}): DocPage[] {
  const pages = entries
    .map((entry) => readDocPage(entry, sources))
    .sort(
      (a, b) =>
        FOLDERS.indexOf(a.folder) - FOLDERS.indexOf(b.folder) ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );
  for (const [index, page] of pages.entries()) {
    const next = pages[index + 1];
    if (next?.folder === page.folder && next.order === page.order) {
      throw new Error(`${page.id}.md and ${next.id}.md have the same order`);
    }
  }
  return pages;
}
