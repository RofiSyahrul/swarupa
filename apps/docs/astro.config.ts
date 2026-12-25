import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { hastPlugins } from './src/features/docs/markdown.ts';

const docs = (folder: string) => fileURLToPath(new URL(`../../docs/${folder}`, import.meta.url));

export default defineConfig({
  // The canonical addresses and the social images need the full address. `astro:env` does not work here.
  site: process.env.SITE_URL ?? 'http://localhost:4521',
  trailingSlash: 'never',
  session: false,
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
    resolve: { alias: { '#design': docs('design'), '#brand': docs('brand') } },
  },
});
