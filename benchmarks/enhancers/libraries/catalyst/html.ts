/**
 * https://github.github.io/catalyst/guide/actions and
 * https://github.github.io/catalyst/guide/targets have these attributes. An action works only
 * inside a custom element, so each row has one.
 */
import type { Html } from '../../library.ts';

const row = (name: string) =>
  `<li class="row" data-targets="row-list.items"><list-row data-targets="row-list.rows"><span class="name" data-target="list-row.label">${name}</span> <button data-action="click:list-row#add">Add</button> <output data-target="list-row.output">0</output></list-row></li>`;

export const html: Html = {
  counters: (counts) =>
    counts
      .map(
        (count) =>
          `<click-counter class="counter"><button data-action="click:click-counter#add">Add</button> <output data-target="click-counter.output">${count}</output></click-counter>`,
      )
      .join('\n'),
  rows: (rows) => `<row-list><ul data-target="row-list.list">
<template data-target="row-list.template">${row('')}</template>
${rows.map(({ name }) => row(name)).join('\n')}
</ul></row-list>`,
};
