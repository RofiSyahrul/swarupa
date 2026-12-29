import { bindText, define, readOnEvent } from 'swarupa';

define('connection-label', ({ get }) => {
  const isOnline = readOnEvent(window, ['online', 'offline'], () => navigator.onLine);

  bindText(get('output'), () => (isOnline.value ? 'online' : 'offline'));
});
