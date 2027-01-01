import { bindText, define, on, signal } from 'swarupa';

define('size-guide', ({ get, queryAll }) => {
  const button = get('button');
  const isInches = signal(false);

  for (const size of queryAll('[data-cm]')) {
    const cm = Number(size.dataset.cm);
    bindText(size, () => (isInches.value ? `${(cm / 2.54).toFixed(1)} in` : `${cm} cm`));
  }
  bindText(button, () => (isInches.value ? 'Show centimeters' : 'Show inches'));
  on(button, 'click', () => {
    isInches.value = !isInches.value;
  });
  // The button works only from now on.
  button.hidden = false;
});
