import { define, on } from 'swarupa';

define('page-header', ({ host }) => {
  const wide = matchMedia('(min-width: 60rem)');
  const update = () => {
    host.classList.toggle('is-wide', wide.matches);
    host.classList.toggle('is-small', scrollY > 100);
  };

  update();
  on(wide, 'change', update);
  on(window, 'scroll', update, { passive: true });
});
