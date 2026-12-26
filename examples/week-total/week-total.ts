import { bindInput, bindText, define, getJson, signal } from 'swarupa';

interface Orders {
  workdays: number[];
  weekend: number[];
}

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

define('week-total', ({ host, get }) => {
  const { workdays, weekend } = getJson<Orders>(host, 'orders');
  const input = get('input');
  const hasWeekend = signal(input.checked);

  bindInput(input, 'checked', hasWeekend);
  bindText(get('output'), () => sum(hasWeekend.value ? [...workdays, ...weekend] : workdays));
});
