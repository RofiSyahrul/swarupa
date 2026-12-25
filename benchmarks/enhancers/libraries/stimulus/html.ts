/**
 * https://stimulus.hotwired.dev/reference/actions, https://stimulus.hotwired.dev/reference/targets
 * and https://stimulus.hotwired.dev/reference/values have these attributes.
 */
import type { Html } from '../../library.ts';

const row = (name: string) =>
  `<li class="row" data-controller="counter" data-counter-count-value="0" data-row-list-target="row"><span class="name" data-row-list-target="name">${name}</span> <button data-action="counter#add">Add</button> <output data-counter-target="output">0</output></li>`;

const LIST_ACTIONS = ['add', 'rename', 'remove', 'reverse', 'move']
  .map((name) => `rows:${name}->row-list#${name}`)
  .join(' ');

export const html: Html = {
  counters: (counts) =>
    counts
      .map(
        (count) =>
          `<click-counter class="counter" data-controller="counter" data-counter-count-value="${count}" data-action="add-all@document->counter#add"><button data-action="counter#add">Add</button> <output data-counter-target="output">${count}</output></click-counter>`,
      )
      .join('\n'),
  rows: (
    rows,
  ) => `<row-list data-controller="row-list" data-action="${LIST_ACTIONS}"><ul data-row-list-target="list">
<template data-row-list-target="template">${row('')}</template>
${rows.map(({ name }) => row(name)).join('\n')}
</ul></row-list>`,
};
