/**
 * https://alpinejs.dev/directives/data, https://alpinejs.dev/directives/on#document and
 * https://alpinejs.dev/directives/for have these attributes. `x-for` makes all rows from its
 * template, and does not use rows that are on the page.
 */
import type { Html } from '../../library.ts';

export const html: Html = {
  counters: (counts) =>
    counts
      .map(
        (count) =>
          `<click-counter class="counter" x-data="{ count: ${count} }" @add-all.document="count++"><button @click="count++">Add</button> <output x-text="count">${count}</output></click-counter>`,
      )
      .join('\n'),
  rows: () => `<row-list x-data><ul>
<template x-for="row in $store.list.rows" :key="row.id"><li class="row" x-data="{ count: 0 }"><span class="name" x-text="row.name"></span> <button @click="count++">Add</button> <output x-text="count">0</output></li></template>
</ul></row-list>`,
};
