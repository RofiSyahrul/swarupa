import { bindAttr, bindText, define, each, on, signal } from 'swarupa';

interface Task {
  id: string;
  name: string;
}

define('task-list', ({ get, queryAll }) => {
  const input = get('input');
  const rows = queryAll('li');
  const names = queryAll('li .name');
  // The first tasks come from the rows of the server.
  const tasks = signal<Task[]>(
    rows.map((row, index) => ({
      id: row.dataset.key ?? '',
      name: names[index]?.textContent ?? '',
    })),
  );
  let added = 0;

  on(get('form'), 'submit', (event) => {
    event.preventDefault();
    tasks.value = [...tasks.value, { id: `new-${++added}`, name: input.value }];
    input.value = '';
  });

  each(
    get('ul'),
    () => tasks.value,
    (task) => task.id,
    ({ get }, task) => {
      const button = get('button');
      bindText(get('.name'), () => task.value.name);
      bindAttr(button, 'aria-label', () => `Remove ${task.value.name}`);
      on(button, 'click', () => {
        tasks.value = tasks.value.filter(({ id }) => id !== task.value.id);
        // The button goes away, so the focus needs a new place.
        input.focus();
      });
    },
  );
});
