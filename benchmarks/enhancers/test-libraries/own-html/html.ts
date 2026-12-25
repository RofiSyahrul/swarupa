import type { Html } from '../../library.ts';

export const html: Html = {
  counters: (counts) =>
    counts
      .map((count) => `<p class="counter own"><button>Add</button> <output>${count}</output></p>`)
      .join(''),
};
