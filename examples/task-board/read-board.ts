import { addTask, type Board, MAX_TASKS, type Show, type Task } from './task-board.shared.ts';

/** The number of characters in a name. */
export const MAX_NAME = 80;

const START: Omit<Task, 'id'>[] = [
  { name: 'Water the plants', isDone: false },
  { name: 'Repair the lamp', isDone: true },
  { name: 'Buy bread', isDone: false },
];
const NAMES = ['task', 'done', 'show'];

export const VIEWS: { show: Show; title: string }[] = [
  { show: 'all', title: 'All' },
  { show: 'open', title: 'Open' },
  { show: 'done', title: 'Done' },
];

const isShow = (text: string | undefined): text is Show => VIEWS.some(({ show }) => show === text);

/** A name that has the same length in each address. An emoji can have more than one character. */
const shorten = (name: string) => [...name.trim()].slice(0, MAX_NAME).join('').trim();

/** Tells if an address has a board. Without one, the page shows its first tasks. */
export const hasBoard = (parameters: URLSearchParams) =>
  NAMES.some((name) => parameters.has(name)) || parameters.has('new');

/** The board of an address, after the change of the button that sent the form. */
export function readBoard(parameters: URLSearchParams): Board {
  const sent = hasBoard(parameters)
    ? [...parameters]
        .filter(([key, name]) => (key === 'task' || key === 'done') && name.trim())
        .map(([key, name]) => ({ name: shorten(name), isDone: key === 'done' }))
    : START;
  const tasks = sent.slice(0, MAX_TASKS).map((task, index) => ({ ...task, id: String(index) }));
  // A button for a view comes after the hidden field with the old one.
  const last = parameters.getAll('show').at(-1);
  const show = isShow(last) ? last : 'all';

  const changed = tasks
    .filter(({ id }) => id !== parameters.get('remove'))
    .map((task) =>
      task.id === parameters.get('toggle') ? { ...task, isDone: !task.isDone } : task,
    );
  const name = parameters.has('add') ? shorten(parameters.get('new') ?? '') : '';
  return { tasks: addTask(changed, name, 'new'), show };
}
