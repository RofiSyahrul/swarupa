import { bindText, define, readVisible } from 'swarupa';

define('last-line', ({ get }) => {
  const isInView = readVisible(get('.last'));

  bindText(get('output'), () => (isInView.value ? 'in view' : 'not in view'));
});
