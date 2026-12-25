import { expect, test } from './library.ts';

test('a component that the user moves to another place keeps its state', async ({ page, open }) => {
  await open(`
    <section aria-label="Left">
      <move-me><button>Move</button> <output></output></move-me>
    </section>
    <section aria-label="Right"></section>`);
  await page.evaluate(() => {
    const { bindText, define, on, onCleanup, signal } = swarupa;
    define('move-me', ({ host, get }) => {
      const moves = signal(0);
      bindText(get('output'), () => `${moves.value} moves`);
      on(get('button'), 'click', () => {
        const other = host.closest('section:first-of-type')
          ? document.querySelector('section:last-of-type')
          : document.querySelector('section:first-of-type');
        other?.append(host);
        moves.value++;
      });
      onCleanup(() => host.append('stopped'));
    });
  });
  const move = page.getByRole('button', { name: 'Move' });
  const right = page.getByRole('region', { name: 'Right' });

  await move.click();
  await expect(right.getByRole('status')).toHaveText('1 moves');
  await move.click();
  await expect(right.getByRole('status')).toHaveCount(0);
  await move.click();
  await expect(right.getByRole('status')).toHaveText('3 moves');
  await expect(page.getByText('stopped')).toHaveCount(0);
});

test('a component that moves together with its parent keeps its state', async ({ page, open }) => {
  await open(
    '<main><article><my-note><output></output></my-note></article></main><footer></footer>',
  );
  const starts = await page.evaluate(async () => {
    let count = 0;
    swarupa.define('my-note', ({ get }) => {
      count++;
      swarupa.bindText(get('output'), () => count);
    });
    await Promise.resolve();
    document.querySelector('footer')?.append(document.querySelector('article') as HTMLElement);
    await Promise.resolve();
    return count;
  });
  expect(starts).toBe(1);
  await expect(page.getByRole('contentinfo').getByRole('status')).toHaveText('1');
});
