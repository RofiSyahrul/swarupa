import { bindText, define, on, signal } from 'swarupa';

define('rice-amount', ({ get }) => {
  const button = get('button');
  const persons = get('.persons');
  const grams = get('.grams');
  const count = signal(Number(persons.textContent));
  const gramsPerPerson = Number(grams.textContent) / count.value;

  bindText(persons, () => count.value);
  bindText(grams, () => count.value * gramsPerPerson);
  on(button, 'click', () => {
    count.value++;
  });
  // The button works only from now on.
  button.hidden = false;
});
