import { bindAttr, define, on, signal } from 'swarupa';

/** Tells if a click on the link opens another page in this tab. The text of the link then moves to its title. */
const opensPage = (link: HTMLAnchorElement, { metaKey, ctrlKey, shiftKey }: MouseEvent) =>
  !(metaKey || ctrlKey || shiftKey || link.target) &&
  link.origin === location.origin &&
  !(link.hash && link.pathname === location.pathname);

define('panel-button', ({ get }) => {
  const button = get('button');
  const isOpen = signal(false);
  const ids = (button.getAttribute('aria-controls') ?? '').split(' ');
  /** The button or a part of the panel. A page can be without some of the parts. */
  const isInside = (target: Element) =>
    [button, ...ids.map((id) => document.getElementById(id))].some((part) =>
      part?.contains(target),
    );
  const close = () => {
    isOpen.value = false;
  };

  bindAttr(button, 'aria-expanded', () => String(isOpen.value));
  on(button, 'click', () => {
    isOpen.value = !isOpen.value;
  });
  // Safari on a phone sends no click for a press on a text.
  on(document, 'pointerdown', ({ target }) => {
    if (!isInside(target as Element)) close();
  });
  on(document, 'click', (event) => {
    const link = (event.target as Element).closest('a');
    if (link && !opensPage(link, event)) close();
  });
  on(document, 'focusin', (event) => {
    const target = event.target as Element;
    // Safari does not focus a pressed button, but the next element around it that can have the focus.
    if (!isInside(target) && !target.contains(button)) close();
  });
  on(document, 'keydown', ({ key }) => {
    if (key !== 'Escape' || !isOpen.value) return;
    close();
    button.focus();
  });
  // A button in the header stays on the page during a navigation.
  on(document, 'astro:after-swap', close);
});
