import type { Engine } from './engine.ts';

/** The adapters, by the name of the package. A process loads only the one that it measures. */
export const engines: Record<string, () => Promise<{ engine: Engine }>> = {
  swarupa: () => import('./engines/swarupa.ts'),
  '@preact/signals-core': () => import('./engines/preact.ts'),
  'alien-signals': () => import('./engines/alien.ts'),
  '@solidjs/signals': () => import('./engines/solid.ts'),
};
