import { bindText, define, readAttr } from 'swarupa';

define('open-label', ({ get }) => {
  const open = readAttr(get('details'), 'open');

  bindText(get('output'), () => (open.value === null ? 'hidden' : 'visible'));
});
