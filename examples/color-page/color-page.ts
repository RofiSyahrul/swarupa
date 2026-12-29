import { bindStyle, bindText, define, delegate, readOnEvent } from 'swarupa';

define('color-field', ({ host }) => {
  delegate(host, 'click', 'button', (_event, button) => {
    host.dispatchEvent(new CustomEvent('color-select', { bubbles: true, detail: button.value }));
  });
});

define('color-page', ({ host, get }) => {
  // There is no event at the start, and thus no color.
  const color = readOnEvent(host, 'color-select', (event) =>
    event instanceof CustomEvent ? event.detail : '',
  );

  bindText(get('output'), () => color.value || 'none');
  bindStyle(get('.sample'), 'background-color', () => color.value);
});
