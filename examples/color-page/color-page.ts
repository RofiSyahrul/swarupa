import { bindStyle, bindText, define, delegate, on, signal } from 'swarupa';

define('color-field', ({ host }) => {
  delegate(host, 'click', 'button', (_event, button) => {
    host.dispatchEvent(new CustomEvent('color-select', { bubbles: true, detail: button.value }));
  });
});

define('color-page', ({ host, get }) => {
  const color = signal('');

  on(host, 'color-select', (event) => {
    if (event instanceof CustomEvent) color.value = event.detail;
  });
  bindText(get('output'), () => color.value || 'none');
  bindStyle(get('.sample'), 'background-color', () => color.value);
});
