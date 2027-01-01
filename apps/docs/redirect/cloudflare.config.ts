import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // The name is a part of the old `workers.dev` address, so it must stay.
    name: 'swarupa',
    compatibilityDate: '2026-12-17',
    domains: ['www.swarupa.dev'],
    workersDev: true,
    previewUrls: true,
  },
});
