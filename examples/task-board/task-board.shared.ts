export interface Task {
  id: string;
  name: string;
  isDone: boolean;
}

export type Show = 'all' | 'open' | 'done';

export interface Board {
  tasks: Task[];
  show: Show;
}

/** The address has all tasks, so it must not be too long. */
export const MAX_TASKS = 20;

export const isShown = ({ isDone }: Task, show: Show) =>
  show === 'all' || isDone === (show === 'done');

/** The tasks with a new one at the end. A name without text, or a full list, changes nothing. */
export const addTask = (tasks: Task[], name: string, id: string): Task[] =>
  name.trim() && tasks.length < MAX_TASKS
    ? [...tasks, { id, name: name.trim(), isDone: false }]
    : tasks;

export const statusOf = (tasks: Task[]) =>
  tasks.length < MAX_TASKS
    ? `Open tasks: ${tasks.filter(({ isDone }) => !isDone).length} of ${tasks.length}.`
    : 'The list is full. Remove a task to add a new one.';

/** The parameters of the address that shows this board. */
export function queryOf({ tasks, show }: Board): string {
  const parameters = new URLSearchParams(
    tasks.map(({ name, isDone }) => [isDone ? 'done' : 'task', name]),
  );
  // Without parameters, the page shows its first tasks, and not an empty list.
  if (show !== 'all' || tasks.length === 0) parameters.set('show', show);
  return `?${parameters}`;
}
