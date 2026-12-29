import { bindClass, define, readOnEvent } from 'swarupa';

define('page-header', ({ host }) => {
  const wide = matchMedia('(min-width: 60rem)');
  const isWide = readOnEvent(wide, 'change', () => wide.matches);
  const isSmall = readOnEvent(window, 'scroll', () => scrollY > 100);

  bindClass(host, 'is-wide', () => isWide.value);
  bindClass(host, 'is-small', () => isSmall.value);
});
