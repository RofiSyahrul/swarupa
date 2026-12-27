/** The files `llms.txt` and `llms-full.txt`. https://llmstxt.org describes the form of the first one. */
import type { DocPage } from '#lib/doc-pages.ts';
import { REPO } from '#lib/links.ts';
import { SECTIONS } from '#lib/sections.shared.ts';
import { groupsOf } from './groups.ts';

const INTRO = [
  '# Swarupa',
  '> Swarupa is a tiny UI framework for HTML that the server renders. It adds behavior to this HTML with custom elements and signals, in under 5 KB. It has no templates in JavaScript, and no virtual DOM.',
];

export function llmsTxt(
  pages: readonly Pick<DocPage, 'folder' | 'path' | 'title' | 'description'>[],
  site: URL,
): string {
  const groups = SECTIONS.flatMap((section) =>
    groupsOf(pages, section.path).flatMap((group) => [
      `## ${section.name === group.name ? group.name : `${section.name}: ${group.name}`}`,
      group.pages
        .map(({ title, path, description }) => {
          return `- [${title}](${new URL(`${path}.md`, site)}): ${description}`;
        })
        .join('\n'),
    ]),
  );
  return `${[
    ...INTRO,
    `The npm package is \`swarupa\`. The code is on [GitHub](${REPO}). All pages below are also in one file: [llms-full.txt](${new URL('/llms-full.txt', site)}).`,
    ...groups,
  ].join('\n\n')}\n`;
}

export const llmsFullTxt = (pages: { path: string; markdown: string }[], site: URL): string =>
  [
    ...INTRO,
    ...pages.flatMap(({ path, markdown }) => ['---', `Page: ${new URL(path, site)}`, markdown]),
  ]
    .map((part) => part.trim())
    .join('\n\n')
    .concat('\n');
