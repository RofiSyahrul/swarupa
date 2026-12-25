/** The HTML from the server, for each library that has no `html.ts`. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Html } from './library.ts';

const row = (name: string) =>
  `<span class="name">${name}</span> <button>Add</button> <output>0</output>`;

export const html: Required<Html> = {
  counters: (counts) =>
    counts
      .map(
        (count) =>
          `<click-counter class="counter"><button>Add</button> <output>${count}</output></click-counter>`,
      )
      .join('\n'),
  rows: (rows) => `<row-list><ul>
<template><li class="row">${row('')}</li></template>
${rows.map(({ id, name }) => `<li class="row" data-key="${id}">${row(name)}</li>`).join('\n')}
</ul></row-list>`,
};

/** The HTML for the library in `folder`: its own functions replace the shared ones. */
export async function loadHtml(folder: string): Promise<Required<Html>> {
  const file = join(folder, 'html.ts');
  const own: { html: Html } = existsSync(file) ? await import(file) : { html: {} };
  return { ...html, ...own.html };
}
