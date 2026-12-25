import type { Html } from '../../library.ts';

const shadow = (content: string) => `<template shadowrootmode="open">${content}</template>`;

const parts = (name: string, count: number) =>
  shadow(`<span class="name">${name}</span> <button>Add</button> <output>${count}</output>`);

export const html: Html = {
  counters: (counts) =>
    counts
      .map((count) => `<click-counter class="counter">${parts('', count)}</click-counter>`)
      .join(''),
  rows: (rows) =>
    `<row-list>${shadow(
      rows.map(({ name }) => `<list-row class="row">${parts(name, 0)}</list-row>`).join(''),
    )}</row-list>`,
};
