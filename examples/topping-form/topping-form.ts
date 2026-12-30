import { bindGroup, bindText, define, on, signal } from 'swarupa';

const PRICE = 2;

define('topping-form', ({ get, queryAll }) => {
  const boxes = queryAll('input');
  // The first values come from the checkboxes that the server selected.
  const toppings = signal(boxes.filter((box) => box.checked).map((box) => box.value));

  bindGroup(get('fieldset'), toppings);
  bindText(get('.names'), () => toppings.value.join(', ') || 'none');
  bindText(get('.total'), () => toppings.value.length * PRICE);
  on(get('.all'), 'click', () => {
    toppings.value = boxes.map((box) => box.value);
  });
});
