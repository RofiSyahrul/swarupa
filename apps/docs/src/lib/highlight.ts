/** Color a file when Astro builds the site. The Worker renders some pages, and it is too small for Shiki. */
import { readFile } from 'node:fs/promises';
import type { AstroUserConfig } from 'astro';
import { codeToHtml } from 'shiki';
import { CODE_STYLE } from './code-style.ts';

type Plugin = Extract<
  NonNullable<NonNullable<AstroUserConfig['vite']>['plugins']>[number],
  { name: string }
>;

const QUERY = '?highlight';

/** `import html from './file.ts?highlight'` gives the HTML of the TypeScript code. */
export const highlight = (): Plugin => ({
  name: 'highlight',
  enforce: 'pre',
  async load(id) {
    if (!id.endsWith(QUERY)) return;
    const file = id.slice(0, -QUERY.length);
    this.addWatchFile(file);
    const code = await readFile(file, 'utf8');
    const html = await codeToHtml(code.trim(), { lang: 'ts', ...CODE_STYLE });
    return `export default ${JSON.stringify(html)};`;
  },
});
