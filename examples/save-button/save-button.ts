import { define, on } from 'swarupa';

define('save-button', ({ host, get }) => {
  on(get('button'), 'click', () => {
    host.classList.add('saved');
  });
});
