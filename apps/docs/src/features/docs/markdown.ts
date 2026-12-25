/** Plugins for the Markdown of the documentation. */
import { posix } from 'node:path';
import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';
import { NEW_TAB, REPO } from '#lib/links.ts';

const PAGES = 'docs/site/';
const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;
const MARKDOWN = /\.md$/;
const EXTERNAL = /^https?:/i;
const NEW_TAB_ELEMENT = {
  type: 'element' as const,
  tagName: 'span',
  properties: { className: ['visually-hidden'] },
  children: [{ type: 'text' as const, value: NEW_TAB }],
};

/** On GitHub, a relative link opens a file. On the site, it opens the page of this file. */
export function siteHref(from: string, href: string): string {
  if (NOT_RELATIVE.test(href)) return href;
  const [file = '', hash] = href.split('#');
  const path = posix.join(posix.dirname(from), file);
  const target =
    path.startsWith(PAGES) && MARKDOWN.test(path)
      ? `/${path.slice(PAGES.length).replace(MARKDOWN, '')}`
      : `${REPO}/blob/main/${path}`;
  return hash ? `${target}#${hash}` : target;
}

export const hastPlugins: SatteriProcessorOptions['hastPlugins'] = [
  {
    name: 'site-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const { href } = node.properties;
        const file = ctx.fileURL?.pathname ?? '';
        const from = file.slice(file.lastIndexOf(`/${PAGES}`) + 1);
        if (typeof href !== 'string') return;
        const target = siteHref(from, href);
        ctx.setProperty(node, 'href', target);
        if (!EXTERNAL.test(target)) return;
        ctx.setProperty(node, 'target', '_blank');
        ctx.appendChild(node, NEW_TAB_ELEMENT);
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
];
