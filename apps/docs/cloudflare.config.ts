import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    // The name is a part of the public address: https://swarupa.sr0f.workers.dev
    name: 'swarupa',
    compatibilityDate: '2026-12-17',
  },
});
