import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { define, on } from 'swarupa';

const MIDDLE_BUTTON = 1;
const CONTROLS = 'a[href], button, summary, label, input, select, textarea';

/** The control at a position. A label stands for its field. */
function controlAt({ clientX, clientY }: MouseEvent): HTMLElement | null | undefined {
  const control = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>(CONTROLS);
  return control instanceof HTMLLabelElement ? control.control : control;
}

/*
 * During the transition between two pages, its pictures are above the page. A click then goes to
 * <html>, and not to the control that the reader sees. This ends the transition and repeats the click.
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
    const control = controlAt(event);
    if (!control || control !== controlAt(start)) return;
    const { ctrlKey, metaKey, shiftKey } = event;
    const isMiddle = event.button === MIDDLE_BUTTON;
    if (control instanceof HTMLAnchorElement) {
      // WebKit ignores the keys of a click that a script makes.
      if (isMiddle || ctrlKey || metaKey || shiftKey) open(control.href, '_blank', 'noopener');
      else control.click();
    } else if (!isMiddle) {
      // A click that a script makes does not move the focus.
      control.focus();
      control.click();
    }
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
