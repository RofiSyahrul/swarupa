import { bindAttr, bindClass, bindText, define, effect, on, signal } from 'swarupa';

define('script-switch', ({ host, get, queryAll }) => {
  const button = get('.switch');
  const input = get('input');
  const isOn = signal(true);

  bindAttr(button, 'aria-checked', () => String(isOn.value));
  bindClass(host, 'is-off', () => !isOn.value);
  bindText(get('.script-state'), () => (isOn.value ? 'the behavior' : 'not loaded'));
  bindText(get('.message'), () =>
    isOn.value ? 'On. The list follows each key.' : 'Off. The button sends the form to the server.',
  );
  on(button, 'click', () => {
    isOn.value = !isOn.value;
  });

  // Without its script, the example does not get the event, and shows the list from the server.
  on(
    host,
    'input',
    (event) => {
      if (!isOn.value) event.stopPropagation();
    },
    { capture: true },
  );
  effect(() => {
    if (isOn.value) input.dispatchEvent(new Event('input', { bubbles: true }));
    else for (const row of queryAll('li')) row.hidden = false;
  });
});
