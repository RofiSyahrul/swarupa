import { bindText, define, each, on, onCleanup, signal } from 'swarupa';

interface User {
  id: string;
  name: string;
}

define('user-search', ({ host, get }) => {
  const input = get('input');
  const status = get('output');
  const users = signal<User[]>([]);
  const message = signal(status.textContent);
  const stopped = signal(0);
  let request: AbortController | undefined;

  // This call must be in the setup. After an `await`, it does nothing.
  onCleanup(() => request?.abort());

  on(input, 'input', async () => {
    if (request) {
      request.abort();
      stopped.value++;
    }
    request = new AbortController();
    const { signal } = request;
    message.value = 'Searching …';
    try {
      const name = encodeURIComponent(input.value);
      const response = await fetch(`${host.dataset.url}?name=${name}`, { signal });
      if (!response.ok) throw new Error(`The server answered with ${response.status}`);
      users.value = await response.json();
      message.value = `Users: ${users.value.length}`;
    } catch (error) {
      // A new search stopped this one, and shows its own result.
      if (signal.aborted) return;
      users.value = [];
      message.value = 'The search does not work now. Try again.';
      console.info(error);
    }
    request = undefined;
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
