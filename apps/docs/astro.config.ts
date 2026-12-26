import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { hastPlugins } from './src/features/docs/markdown.ts';
import { searchPagesFile } from './src/shell/search/search-pages.ts';

export default defineConfig({
  // The canonical addresses and the social images need the full address. `astro:env` does not work here.
  site: process.env.SITE_URL ?? 'http://localhost:4521',
  trailingSlash: 'never',
  session: false,
  integrations: [searchPagesFile()],
  adapter: cloudflare({
    imageService: 'passthrough',
    // The social images use fonts and sharp, which do not run in the Worker.
    prerenderEnvironment: 'node',
  }),
  // A strict Content-Security-Policy permits no inline style and no inline script.
  build: { format: 'file', inlineStylesheets: 'never' },
  markdown: { syntaxHighlight: 'prism', processor: satteri({ hastPlugins }) },
  vite: {
    build: { assetsInlineLimit: 0 },
    // Prism loads its languages with require(), which does not work in a bundle.
    environments: { prerender: { resolve: { external: ['prismjs'] } } },
  },
});
