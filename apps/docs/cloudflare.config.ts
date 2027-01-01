import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // The name is a part of the address of each preview. The Worker in `redirect/` has the name `swarupa`.
    name: 'swarupa-docs',
    compatibilityDate: '2026-12-17',
    domains: ['swarupa.dev'],
    workersDev: false,
    previewUrls: true,
  },
});
