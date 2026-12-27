/** Plugins for the Markdown of the documentation. */
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createSatteriMarkdownProcessor,
  type SatteriProcessorOptions,
} from '@astrojs/markdown-satteri';
import type { Element } from 'hast';
import { convertCommands, hasPackageManager } from '#components/command-tabs/command-tabs.ts';
import { DEMOS } from '#lib/demos.ts';
import { NEW_TAB, REPO } from '#lib/links.ts';

const PAGES = 'docs/site/';
const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;
const MARKDOWN = /\.md$/;
const EXAMPLE = /^examples\/([a-z0-9-]+)\/?$/;
const RESULTS = /^benchmarks\/results\/([a-z0-9-]+)\.json$/;
const FOLDER = /\/$/;
const EXAMPLE_PLACE = /<doc-example data-name="([^"]+)">/g;
/** Also a block without a language, which Shiki calls `plaintext`. */
const SHELL = /(?:^|-)(?:sh|bash|shell|console|text|plaintext|undefined)$/;
const COMMAND = /(?:^|\s)(?:npm|npx|pnpm|yarn) /;
const EXTERNAL = /^https?:/i;
/** The address of each demo, by the name of its folder in `examples/`. */
const DEMO_PATHS = new Map(DEMOS.map(({ example, path }) => [example, path]));
const NEW_TAB_ELEMENT = {
  type: 'element' as const,
  tagName: 'span',
  properties: { className: ['visually-hidden'] },
  children: [{ type: 'text' as const, value: NEW_TAB }],
};

/** On GitHub, a relative link opens a file. On the site, it opens the page of this file, or the demo. */
export function siteHref(from: string, href: string): string {
  if (NOT_RELATIVE.test(href)) return href;
  const [file = '', hash] = href.split('#');
  const path = posix.join(posix.dirname(from), file);
  const [, example = ''] = EXAMPLE.exec(path) ?? [];
  const demoPath = DEMO_PATHS.get(example);
  if (!demoPath && (example || FOLDER.test(path))) {
    return `${REPO}/tree/main/${path.replace(FOLDER, '')}`;
  }
  const page =
    path.startsWith(PAGES) && MARKDOWN.test(path)
      ? `/${path.slice(PAGES.length).replace(MARKDOWN, '')}`
      : `${REPO}/blob/main/${path}`;
  const target = demoPath ?? page;
  return hash ? `${target}#${hash}` : target;
}

/** The name of the example, or of the file with results, that a link in its own paragraph shows. */
export function placeOf(from: string, href: string): { example?: string; results?: string } {
  if (NOT_RELATIVE.test(href)) return {};
  const path = posix.join(posix.dirname(from), href);
  return { example: EXAMPLE.exec(path)?.[1], results: RESULTS.exec(path)?.[1] };
}

/** The path of the file in the repo. */
function pathOf(fileURL: URL | undefined): string {
  const file = fileURL?.pathname ?? '';
  return file.slice(file.lastIndexOf(`/${PAGES}`) + 1);
}

/** The language of a `<pre>`, as Shiki or the Markdown writes it. */
function languageOf({ properties, children: [code] }: Element): string {
  const classes = code?.type === 'element' ? code.properties.className : undefined;
  return String(properties['data-language'] ?? properties.dataLanguage ?? classes);
}

export const hastPlugins: SatteriProcessorOptions['hastPlugins'] = [
  {
    // `doc-page.astro` puts the example or the charts of the results there. It must come before the plugin that changes the links.
    name: 'places',
    element: {
      filter: ['p'],
      visit(node, ctx) {
        const [link, ...others] = node.children;
        if (link?.type !== 'element' || link.tagName !== 'a' || others.length > 0) return;
        if (ctx.parent(node)?.type !== 'root') return;
        const { href } = link.properties;
        if (typeof href !== 'string') return;
        const { example, results } = placeOf(pathOf(ctx.fileURL), href);
        if (results) {
          ctx.replaceNode(node, {
            type: 'element',
            tagName: 'doc-results',
            properties: { 'data-file': results },
            children: [],
          });
          return;
        }
        if (!example) return;
        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'doc-example',
          properties: { 'data-name': example },
          children: link.children,
        });
      },
    },
  },
  {
    name: 'site-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const { href } = node.properties;
        if (typeof href !== 'string') return;
        const target = siteHref(pathOf(ctx.fileURL), href);
        ctx.setProperty(node, 'href', target);
        if (!EXTERNAL.test(target)) return;
        ctx.setProperty(node, 'target', '_blank');
        ctx.appendChild(node, NEW_TAB_ELEMENT);
      },
    },
  },
  {
    // `doc-page.astro` puts the tabs of the package managers there. Shiki ran before, and keeps the text.
    name: 'commands',
    element: {
      filter: ['pre', 'code'],
      visit(node, ctx) {
        const text = ctx.textContent(node).trim();
        const path = pathOf(ctx.fileURL);
        if (node.tagName === 'code') {
          const parent = ctx.parent(node);
          const isInBlock = parent?.type === 'element' && parent.tagName === 'pre';
          if (isInBlock || !COMMAND.test(text)) return;
          throw new Error(`${path}: put the command "${text}" in a code block`);
        }
        if (!SHELL.test(languageOf(node)) || !hasPackageManager(text)) return;
        try {
          convertCommands(text);
        } catch (error) {
          throw new Error(`${path}: ${(error as Error).message}`);
        }
        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'doc-command',
          properties: { 'data-text': encodeURIComponent(text) },
          children: [],
        });
      },
    },
  },
  {
    // A code sample can scroll, so a keyboard must reach it.
    name: 'focusable-code',
    element: {
      filter: ['pre'],
      visit(node, ctx) {
        ctx.setProperty(node, 'tabIndex', 0);
      },
    },
  },
  {
    // `doc-page.astro` puts a `<StickyTable>` there.
    name: 'tables',
    element: {
      filter: ['table'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'doc-table',
          properties: {},
          children: [],
        });
      },
    },
  },
];

const processor = createSatteriMarkdownProcessor({ syntaxHighlight: false, hastPlugins });

/** The names of the examples that a text shows on the site. `from` is the path of its file in the repo. */
export async function readExampleNames(from: string, markdown: string): Promise<string[]> {
  const { code } = await (await processor).render(markdown, { fileURL: pathToFileURL(from) });
  return [...code.matchAll(EXAMPLE_PLACE)].map(([, name = '']) => name);
}
