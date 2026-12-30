import { bindInput, bindText, define, each, effect, getAbortSignal, signal } from 'swarupa';

interface User {
  id: string;
  name: string;
}

define('user-search', ({ host, get }) => {
  const input = get('input');
  const status = get('output');
  const help = status.textContent;
  const name = signal(input.value);
  const users = signal<User[]>([]);
  const message = signal(help);
  const stopped = signal(0);

  async function load(text: string, request: AbortSignal) {
    message.value = 'Searching …';
    try {
      const address = `${host.dataset.url}?name=${encodeURIComponent(text)}`;
      const response = await fetch(address, { signal: request });
      if (!response.ok) throw new Error(`The server answered with ${response.status}`);
      const found: User[] = await response.json();
      users.value = found;
      message.value = `Users: ${found.length}`;
    } catch (error) {
      // A new search stopped this one, and shows its own result.
      if (request.aborted) {
        stopped.value++;
        return;
      }
      users.value = [];
      message.value = 'The search does not work now. Try again.';
      console.info(error);
    }
  }

  bindInput(input, 'value', name);
  effect(() => {
    if (name.value) {
      // The request stops when the name changes, or when the component leaves the page.
      load(name.value, getAbortSignal());
    } else {
      users.value = [];
      message.value = help;
    }
  });

  bindText(status, () => message.value);
  bindText(get('.stopped'), () => stopped.value);
  each(
    get('ul'),
    () => users.value,
    (user) => user.id,
    ({ host }, user) => {
      bindText(host, () => user.value.name);
    },
  );
});
