import { bindInput, bindText, computed, define, each, signal } from 'swarupa';

define('number-list', ({ get, queryAll }) => {
  const inputs = queryAll('li input');
  const numbers = signal(
    queryAll('li').map((row, index) => ({
      id: row.dataset.key ?? '',
      amount: inputs[index]?.valueAsNumber ?? 0,
    })),
  );

  each(
    get('ul'),
    () => numbers.value,
    (item) => item.id,
    ({ get }, item) => {
      bindInput(get('input'), 'valueAsNumber', {
        get value() {
          return item.value.amount;
        },
        set value(amount) {
          const { id } = item.value;
          numbers.value = numbers.value.map((other) =>
            other.id === id ? { ...other, amount } : other,
          );
        },
      });
    },
  );

  const sum = computed(() => numbers.value.reduce((total, { amount }) => total + (amount || 0), 0));
  bindText(get('output'), () => sum.value);
});
