/** The demos. The menu, the search, the social images, `docs-check` and the pages use this list. */

import type { FunctionGroup } from './functions.ts';

export interface Demo {
  title: string;
  description: string;
  path: string;
  /** The name of its folder in `examples/`. */
  example: string;
  /** The text below the title. */
  intro: string;
  /** What the demo does with each function. */
  functions: FunctionGroup[];
}

export const DEMOS_PAGE = {
  title: 'Demos',
  description: 'Three small apps that use many parts of Swarupa together, with their code.',
  path: '/demos',
};

export const DEMOS: Demo[] = [
  {
    title: 'Table with filter and sort',
    description: 'A table of the planets that the server renders. The script moves the same rows.',
    path: '/demos/table',
    example: 'planet-table',
    intro:
      'The server sends the rows of the table. Without the script, the button and the names of the columns load a new page. With the script, the same rows move.',
    functions: [
      { names: ['each()'], text: 'Moves the rows, and keeps their elements' },
      { names: ['signal()', 'computed()'], text: 'Hold the filter, the sort and the visible rows' },
      { names: ['getJson()'], text: 'Reads the planets that the first page does not show' },
      { names: ['bindInput()'], text: 'Connects the filter field' },
      { names: ['bindAttr()'], text: 'Tells a screen reader the direction of the sort' },
      { names: ['effect()', 'onCleanup()'], text: 'Keep the address equal to the view' },
    ],
  },
  {
    title: 'Task list',
    description: 'A list of tasks without a database. Its address has all tasks, so it can reload.',
    path: '/demos/tasks',
    example: 'task-board',
    intro:
      'Add, complete and remove tasks. The address of the page has all of them, and the server stores nothing. Without the script, each button loads the page again.',
    functions: [
      { names: ['each()'], text: 'Starts from the rows of the server, and adds new ones' },
      { names: ['signal()', 'computed()'], text: 'Hold the tasks, the view and the address' },
      { names: ['on()'], text: 'Listens to the form and to the buttons of each row' },
      {
        names: ['bindText()', 'bindAttr()'],
        text: 'Keep the names, the states and the status correct',
      },
      { names: ['effect()', 'onCleanup()'], text: 'Keep the address equal to the tasks' },
    ],
  },
  {
    title: 'Form with validation',
    description: 'A booking form in plain HTML. The browser and the server use the same rules.',
    path: '/demos/form',
    example: 'booking-form',
    intro:
      'Without the script, the browser checks the fields, and the server answers with a page. With the script, each error is next to its field. The server stores nothing and sends no email.',
    functions: [
      { names: ['on()'], text: 'Listens to the fields, and sends the form' },
      { names: ['signal()', 'computed()'], text: 'Hold the values, the answer and the errors' },
      { names: ['bindText()'], text: 'Shows each error and the answer of the server' },
      { names: ['bindAttr()'], text: 'Tells a screen reader which fields are incorrect' },
    ],
  },
];

export const BOOKING_RESULT = {
  title: 'Answer to your booking',
  description: 'The server checked the booking of the demo form. It stored nothing.',
  path: '/demos/form/result',
};

/** The demo at an address. */
export function demoAt(path: string): Demo {
  const demo = DEMOS.find((other) => other.path === path);
  if (!demo) throw new Error(`${path} is not a demo`);
  return demo;
}

/** The demos in the form that the search reads. */
export const DEMOS_FOR_SEARCH = [
  { ...DEMOS_PAGE, headings: [], text: DEMOS_PAGE.description },
  ...DEMOS.map(({ title, description, path, intro, functions }) => ({
    title,
    description,
    path,
    headings: ['Demo'],
    text: [intro, ...functions.map(({ names, text }) => `${names.join(', ')}: ${text}.`)].join(' '),
  })),
];
