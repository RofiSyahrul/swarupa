import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { hastPlugins } from './src/features/docs/markdown.ts';
import { CODE_STYLE } from './src/lib/code-style.ts';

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
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: CODE_STYLE,
    processor: satteri({ hastPlugins }),
  },
  vite: {
    build: { assetsInlineLimit: 0 },
    plugins: [
      {
        // Vite preloads the library for the script of an example, but the page has it already.
        // Only a plugin can set this, because Astro replaces the option of the browser code.
        name: 'no-preload',
        configEnvironment: (name) =>
          name === 'client' ? { build: { modulePreload: false } } : undefined,
      },
    ],
  },
});
