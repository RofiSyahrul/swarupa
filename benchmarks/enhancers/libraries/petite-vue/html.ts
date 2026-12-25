/**
 * https://github.com/vuejs/petite-vue#readme has these attributes. `v-for` makes all rows, and does
 * not use rows that are on the page. The `div` is one region for all counters. With 1,000 regions,
 * `unmount()` needs more than 100 times longer.
 */
import type { Html } from '../../library.ts';

export const html: Html = {
  counters: (counts) =>
    `<div v-scope>${counts
      .map(
        (count) =>
          `<click-counter class="counter" v-scope="Counter(${count})" @vue:mounted="listen" @vue:unmounted="stop"><button @click="add">Add</button> <output v-text="count">${count}</output></click-counter>`,
      )
      .join('\n')}</div>`,
  rows: () => `<row-list v-scope><ul>
<li class="row" v-for="row in list.rows" :key="row.id" v-scope="{ count: 0 }"><span class="name" v-text="row.name"></span> <button @click="count++">Add</button> <output v-text="count">0</output></li>
</ul></row-list>`,
};
