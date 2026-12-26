import { bindText, define, onVisible, signal } from 'swarupa';

define('seen-mark', ({ get }) => {
  const isRead = signal(false);

  bindText(get('output'), () => (isRead.value ? 'all' : 'a part'));
  onVisible(get('.end'), () => {
    isRead.value = true;
  });
});
