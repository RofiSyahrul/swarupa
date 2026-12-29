import { bindClass, define, on, readOnEvent, signal } from 'swarupa';

/** The smallest movement in pixels that has a direction. */
const STEP = 4;

/* CSS makes the header sticky. This adds its shadow, and hides it on a low screen. */
define('site-header', ({ host }) => {
  const lowScreen = matchMedia('(max-height: 479px)');
  // Safari scrolls above the top of the page for a moment, and the position is then negative.
  const isScrolled = readOnEvent(document, 'scroll', () => scrollY > 0);
  const isAway = signal(false);
  let lastTop = scrollY;

  const show = () => {
    isAway.value = false;
  };
  /** The reader uses the header or the bar of the sections. */
  const isInUse = () =>
    document.querySelector(
      'panel-button [aria-expanded="true"], :is(site-header, page-menu) :focus',
    ) !== null;

  bindClass(host, 'is-scrolled', () => isScrolled.value);
  bindClass(host, 'is-away', () => isAway.value);
  on(document, 'scroll', () => {
    const top = Math.max(0, scrollY);
    if (Math.abs(top - lastTop) < STEP) return;
    isAway.value = lowScreen.matches && top > lastTop && top > host.offsetHeight && !isInUse();
    lastTop = top;
  });
  on(document, 'focusin', ({ target }) => {
    if ((target as Element).closest('site-header, page-menu')) show();
  });
  on(lowScreen, 'change', show);
});
