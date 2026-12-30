import { bindAttr, bindStyle, bindText, define, each, flush, on, signal } from 'swarupa';

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** Change the page with an animation, if the browser has it and the user wants it. */
function animate(change: () => void) {
  if (lessMotion.matches || !document.startViewTransition) {
    change();
    return;
  }
  const transition = document.startViewTransition(() => {
    change();
    // The browser takes the new picture directly after this function.
    flush();
  });
  // A newer animation can replace this one. The change is on the page in each case.
  transition.ready.catch(() => {});
}

define('guest-list', ({ get, queryAll }) => {
  const list = get('ul');
  const names = queryAll('li .name');
  const all = queryAll('li').map((row, index) => ({
    id: row.dataset.key ?? '',
    name: names[index]?.textContent ?? '',
  }));
  const guests = signal(all);

  each(
    list,
    () => guests.value,
    (guest) => guest.id,
    ({ host, get }, guest) => {
      const button = get('button');
      // The browser connects the old and the new picture of a row by this name.
      bindStyle(host, 'view-transition-name', () => `guest-${guest.value.id}`);
      bindText(get('.name'), () => guest.value.name);
      bindAttr(button, 'aria-label', () => `Remove ${guest.value.name}`);
      on(button, 'click', () => {
        const { id } = guest.value;
        animate(() => {
          guests.value = guests.value.filter((other) => other.id !== id);
          // The button goes away, so the focus needs a new place.
          list.focus();
        });
      });
    },
  );

  on(get('.reset'), 'click', () => {
    animate(() => {
      guests.value = all;
    });
  });
});
