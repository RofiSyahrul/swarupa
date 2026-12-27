import { define, on } from 'swarupa';

define('close-box', ({ host, get }) => {
  on(get('button.close'), 'click', () => host.remove());
  on(document, 'keydown', (event) => {
    if (event.key === 'Escape') host.remove();
  });
});
