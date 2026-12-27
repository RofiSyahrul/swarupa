import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig, envField } from 'astro/config';
import { hastPlugins } from './src/features/docs/markdown.ts';
import { CODE_STYLE } from './src/lib/code-style.ts';
import { headersFile } from './src/lib/headers.ts';
import { highlight } from './src/lib/highlight.ts';
import { REDIRECTS } from './src/lib/section-pages.ts';

// `astro:env` does not work in this file.
const site = process.env.SITE_URL ?? 'http://localhost:4521';
const isPreview = process.env.SITE_PREVIEW === 'true';

const build = {
  format: 'file',
  assets: '_astro',
  // A strict Content-Security-Policy permits no inline style and no inline script.
  inlineStylesheets: 'never',
} as const;
/** The names of the files in the browser do not show the names of the source files. */
const ASSET_NAMES = `${build.assets}/[ext]/[hash].[ext]`;

export default defineConfig({
  // The canonical addresses and the social images need the full address.
  site,
  trailingSlash: 'never',
  env: {
    schema: {
      // The build for a preview sets it. Each page then has `noindex`.
      SITE_PREVIEW: envField.boolean({ context: 'server', access: 'public', default: false }),
    },
  },
  redirects: REDIRECTS,
  session: false,
  adapter: cloudflare({
    imageService: 'passthrough',
    // The social images use fonts and sharp, which do not run in the Worker.
    prerenderEnvironment: 'node',
  }),
  build,
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: CODE_STYLE,
    processor: satteri({ hastPlugins }),
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
      rolldownOptions: { output: { assetFileNames: ASSET_NAMES } },
    },
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              entryFileNames: `${build.assets}/js/_[hash].js`,
              chunkFileNames: `${build.assets}/js/c_[hash].js`,
              assetFileNames: ASSET_NAMES,
            },
          },
        },
      },
    },
    plugins: [
      highlight(),
      {
        // Vite preloads the library for the script of an example, but the page has it already.
        // Only a plugin can set this, because Astro replaces the option of the browser code.
        name: 'no-preload',
        configEnvironment: (name) =>
          name === 'client' ? { build: { modulePreload: false } } : undefined,
      },
      {
        name: 'headers-file',
        applyToEnvironment: ({ name }) => name === 'client',
        generateBundle() {
          const source = headersFile({ site, isPreview });
          this.emitFile({ type: 'asset', fileName: '_headers', source });
        },
      },
    ],
  },
});
