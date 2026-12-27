import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { define, on } from 'swarupa';

const MIDDLE_BUTTON = 1;
/** The link at a position. */
const linkAt = ({ clientX, clientY }: MouseEvent) =>
  document.elementFromPoint(clientX, clientY)?.closest<HTMLAnchorElement>('a[href]');

/*
 * During the transition between two pages, its pictures are above the page. A click then goes to
 * <html>, and not to the link that the reader sees. This ends the transition and opens the link.
 */
define('transition-click', () => {
  let transition: ViewTransition | undefined;
  let press: MouseEvent | undefined;

  function repeatClick(event: MouseEvent) {
    const start = press;
    press = undefined;
    // The second click of a double-click can come after the first one opened this page.
    if (start?.target !== document.documentElement || event.detail > 1) return;
    // Without this, a skip before the first picture is an error on the page.
    transition?.ready.catch(() => {});
    // The browser finds no element below the pictures.
    transition?.skipTransition();
    const link = linkAt(event);
    if (!link || link !== linkAt(start)) return;
    const { button, ctrlKey, metaKey, shiftKey } = event;
    // WebKit ignores the keys of a click that a script makes.
    if (button === MIDDLE_BUTTON || ctrlKey || metaKey || shiftKey) {
      open(link.href, '_blank', 'noopener');
    } else link.click();
  }

  on(document, 'astro:before-swap', (event) => {
    transition = (event as TransitionBeforeSwapEvent).viewTransition;
    // The reader pressed on the old page.
    press = undefined;
  });
  // After a touch, the browser sends these events only for a tap, and not when the page scrolls.
  on(document, 'mousedown', (event) => {
    press = event;
  });
  // On a Mac, Ctrl and a click open the menu of the browser, and not the link.
  on(document, 'contextmenu', () => {
    press = undefined;
  });
  // Firefox sends no `click` when the transition ends after the press, and no `auxclick` to <html>.
  on(document, 'mouseup', (event) => {
    if (event.button <= MIDDLE_BUTTON) repeatClick(event);
  });
});
