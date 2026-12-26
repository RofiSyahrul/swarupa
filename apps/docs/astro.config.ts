import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { hastPlugins } from './src/features/docs/markdown.ts';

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
    plugins: [
      {
        // Vite preloads the library for the script of an example, but the page has it already.
        // Only a plugin can set this, because Astro replaces the option of the browser code.
        name: 'no-preload',
        configEnvironment: (name) =>
          name === 'client'
            ? { build: { modulePreload: { resolveDependencies: () => [] } } }
            : undefined,
      },
    ],
  },
});
