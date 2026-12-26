import { bindAttr, bindText, computed, define, each, effect, on, onCleanup, signal } from 'swarupa';
import { addTask, isShown, queryOf, type Show, statusOf, type Task } from './task-board.shared.ts';

define('task-board', ({ get, queryAll }) => {
  const input = get('input[name=new]');
  // The first tasks come from the rows of the server.
  const toggles = queryAll('li .toggle');
  const tasks = signal<Task[]>(
    queryAll('li').map((row, index) => ({
      id: row.dataset.key ?? '',
      name: toggles[index]?.textContent.trim() ?? '',
      isDone: toggles[index]?.getAttribute('aria-pressed') === 'true',
    })),
  );
  const show = signal(get('input[name=show]').value as Show);
  let added = 0;

  on(get('form'), 'submit', (event) => {
    event.preventDefault();
    const next = addTask(tasks.value, input.value, `new-${++added}`);
    // A full list does not get the task, so the field keeps the text.
    if (next === tasks.value) return;
    tasks.value = next;
    input.value = '';
    input.focus();
  });
  for (const button of queryAll('.views button')) {
    bindAttr(button, 'aria-pressed', () => String(button.value === show.value));
    on(button, 'click', (event) => {
      event.preventDefault();
      show.value = button.value as Show;
    });
  }
  bindText(get('[role=status]'), () => statusOf(tasks.value));
  bindAttr(get('.empty'), 'hidden', () => tasks.value.some((task) => isShown(task, show.value)));

  /** Move the focus before its row goes away: to the next row, the one before it, or the field. */
  const leave = (row: HTMLElement) => {
    const rows: HTMLElement[] = queryAll('li:not([hidden])');
    const index = rows.indexOf(row);
    const next = rows[index + 1] ?? rows[index - 1];
    (next?.querySelector<HTMLElement>('.toggle') ?? input).focus();
  };

  // The view only hides rows, as on the server. A task thus keeps its row in each view.
  each(
    get('ul'),
    () => tasks.value,
    ({ id }) => id,
    ({ host, get }, task) => {
      const toggle = get('.toggle');
      const remove = get('.remove');
      bindAttr(host, 'hidden', () => !isShown(task.value, show.value));
      bindText(toggle, () => task.value.name);
      bindAttr(toggle, 'aria-label', () => `Done: ${task.value.name}`);
      bindAttr(toggle, 'aria-pressed', () => String(task.value.isDone));
      bindAttr(remove, 'aria-label', () => `Remove ${task.value.name}`);
      on(toggle, 'click', (event) => {
        event.preventDefault();
        const changed = { ...task.value, isDone: !task.value.isDone };
        if (!isShown(changed, show.value)) leave(host);
        tasks.value = tasks.value.map((other) => (other.id === changed.id ? changed : other));
      });
      on(remove, 'click', (event) => {
        event.preventDefault();
        leave(host);
        const { id } = task.value;
        tasks.value = tasks.value.filter((other) => other.id !== id);
      });
    },
  );

  // A reload or a bookmark shows the same tasks. Safari limits how often a page changes its address.
  const query = computed(() => queryOf({ tasks: tasks.value, show: show.value }));
  let written = query.value;
  effect(() => {
    const next = query.value;
    if (next === written) return;
    const timer = setTimeout(() => {
      written = next;
      history.replaceState(history.state, '', next);
    }, 300);
    onCleanup(() => clearTimeout(timer));
  });
});
