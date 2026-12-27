import { bindInput, bindText, computed, define, effect, on, signal } from 'swarupa';

define('password-fields', ({ get }) => {
  const first = get('input.first');
  const second = get('input.second');
  const password = signal(first.value);
  const repeated = signal(second.value);
  bindInput(first, 'value', password);
  bindInput(second, 'value', repeated);

  const error = computed(() =>
    password.value === repeated.value ? '' : 'The two passwords are different.',
  );
  effect(() => second.setCustomValidity(error.value));
  bindText(get('output'), () =>
    repeated.value ? error.value || 'The two passwords are equal.' : '',
  );
  // The browser sends this event only if all fields are correct. This form has nothing to send.
  on(get('form'), 'submit', (event) => event.preventDefault());
});
