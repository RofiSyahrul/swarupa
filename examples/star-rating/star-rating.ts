import { bindAttr, bindText, define, exposeProp, on, signal } from 'swarupa';

interface StarRatingElement extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'star-rating': StarRatingElement;
  }
}

define('star-rating', ({ host, queryAll }) => {
  const value = exposeProp(host, 'value', 0);

  for (const [index, button] of queryAll('button').entries()) {
    const stars = index + 1;
    bindText(button, () => (stars <= value.value ? '★' : '☆'));
    bindAttr(button, 'aria-pressed', () => String(stars === value.value));
    on(button, 'click', () => {
      value.value = stars;
    });
  }
});

define('review-form', ({ get }) => {
  const rating = get('star-rating');
  const message = signal('');

  bindText(get('output'), () => message.value);
  on(get('.clear'), 'click', () => {
    rating.value = 0;
  });
  on(get('.send'), 'click', () => {
    message.value = `You sent ${rating.value} of 5 stars.`;
  });
});
