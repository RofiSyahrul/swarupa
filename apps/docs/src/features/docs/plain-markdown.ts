/** The Markdown of a page for a reader without the site, such as an LLM. */
import { posix } from 'node:path';
import { markdownToMdast } from 'satteri';
import type { DocEntry } from '#lib/doc-pages.ts';
import { REPO } from '#lib/links.ts';
import { ownPageOf } from '#lib/own-pages.ts';
import { type ResultFile, readResults } from './benchmark-results/benchmark-results.ts';
import { placeOf, siteHref } from './markdown.ts';
import { readExample } from './running-example/running-example.ts';

interface Context {
  /** The full address of the site. */
  site: URL;
  /** The files of the examples by their path. */
  sources: Record<string, string>;
  /** The files with recorded results by their name, without `.json`. */
  results: ReadonlyMap<string, ResultFile>;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

type Root = Awaited<ReturnType<typeof markdownToMdast>>;
type Node = Root | Root['children'][number];

const PAGE = /^[^#]+\.md(?=#|$)/;
const FENCES = /`{3,}/g;

/** The full address of a link. A link to a page or a section of the documentation opens its Markdown. */
function textHref(from: string, href: string, site: URL): string {
  // `llms-full.txt` has all pages, so a link to a section needs the address of its page.
  if (href.startsWith('#')) return textHref(from, `${posix.basename(from)}${href}`, site);
  const target = siteHref(from, href);
  if (!target.startsWith('/')) return target;
  const url = new URL(target, site);
  if (PAGE.test(href)) url.pathname += '.md';
  return url.href;
}

function codeBlock(lang: string, code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(FENCES)].map(([marks]) => marks.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}${lang}\n${code}\n${fence}`;
}

function exampleText(name: string, title: string, { site, sources }: Context): string {
  const ownPage = ownPageOf(name);
  return [
    `Example: [${title}](${REPO}/tree/main/examples/${name})`,
    ...(ownPage
      ? [
          `This example needs the full window. [Open it on its own page](${new URL(ownPage.path, site)}).`,
        ]
      : []),
    ...readExample(name, sources).files.flatMap((file) => [
      `\`${file.name}\`:`,
      codeBlock(file.lang, file.code),
    ]),
  ].join('\n\n');
}

function resultsText(name: string, { results }: Context): string {
  const file = results.get(name);
  if (!file) throw new Error(`There is no file ${name}.json with results`);
  const { sections, facts, commit } = readResults(file);
  const bars = sections.flatMap(({ charts }) => charts.flatMap((chart) => chart.bars));
  const own = bars.filter(({ isSwarupa }) => isSwarupa);
  const libraries = [...new Set([...own, ...bars].map((bar) => bar.name))];
  const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [
    'The site shows these results as charts, with one bar for each library. Here, each row is a case, and each column is a library. A lower number is better.',
    ...sections.flatMap(({ title, charts }) => [
      `### ${title}`,
      [
        row(['Case', ...libraries]),
        `|${'---|'.repeat(libraries.length + 1)}`,
        ...charts.map((chart) => {
          const cells = new Map(
            chart.bars.map(({ name, text, detail }) => [
              name,
              detail ? `${text} (${detail})` : text,
            ]),
          );
          return row([chart.name, ...libraries.map((library) => cells.get(library) ?? '')]);
        }),
      ].join('\n'),
    ]),
    '### How this run was made',
    [
      ...facts.map((fact) => `- ${fact.name}: ${fact.text}`),
      `- Code: [Commit ${commit.slice(0, 7)}](${REPO}/tree/${commit})`,
      `- All rounds: [${name}.json](${REPO}/blob/main/benchmarks/results/${name}.json)`,
    ].join('\n'),
  ].join('\n\n');
}

/** The Markdown of a page, with full addresses, and with the text of its examples and results. */
export function markdownOf({ id, body = '' }: Pick<DocEntry, 'id' | 'body'>, context: Context) {
  const from = `docs/site/${id}.md`;
  const edits: Edit[] = [];

  /** The same rule as the plugin `places` of the site: a link that is a paragraph of its own. */
  function placeText(node: Node): string | undefined {
    if (node.type !== 'paragraph') return;
    const [link, ...others] = node.children;
    if (link?.type !== 'link' || others.length > 0) return;
    const { example, results } = placeOf(from, link.url);
    if (results) return resultsText(results, context);
    if (!example) return;
    const [first] = link.children;
    if (!first) throw new Error(`${from}: the link to ${link.url} needs a text`);
    const title = body.slice(
      first.position?.start.offset,
      link.children.at(-1)?.position?.end.offset,
    );
    return exampleText(example, title, context);
  }

  function visit(node: Node, isInRoot = false) {
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? 0;
    const place = isInRoot ? placeText(node) : undefined;
    if (place !== undefined) {
      edits.push({ start, end, text: place });
      return;
    }
    if (node.type === 'definition') {
      throw new Error(`${from}: put the address ${node.url} in the link itself`);
    }
    if (node.type === 'link') {
      const text = textHref(from, node.url, context.site);
      if (text !== node.url) {
        const label = node.children.at(-1)?.position?.end.offset ?? start;
        const address = body.indexOf(node.url, body.indexOf('](', label));
        if (address < 0 || address >= end) {
          throw new Error(`${from}: write the address ${node.url} without an escape`);
        }
        edits.push({ start: address, end: address + node.url.length, text });
      }
    }
    if ('children' in node) for (const child of node.children) visit(child, node.type === 'root');
  }
  visit(markdownToMdast(body));

  let text = '';
  let end = 0;
  for (const edit of edits) {
    text += body.slice(end, edit.start) + edit.text;
    end = edit.end;
  }
  return `${(text + body.slice(end)).trim()}\n`;
}
