import { expect, test } from './library.ts';

test('on, delegate and style work with SVG and MathML elements', async ({ page, open }) => {
  await open(`<my-chart>
    <svg width="100" height="50">
      <rect role="button" aria-label="Monday" width="50" height="50" />
      <rect role="button" aria-label="Tuesday" x="50" width="50" height="50" />
    </svg>
    <math><mi>y</mi></math>
    <output></output>
  </my-chart>`);
  await page.evaluate(() => {
    const { define, delegate, on, signal, style, text } = swarupa;
    define('my-chart', ({ get }) => {
      const day = signal('');
      const x = signal(0);
      const svg = get('svg');
      delegate(svg, 'click', 'rect', (_event, match) => {
        day.value = match.getAttribute('aria-label') ?? '';
      });
      on(svg, 'click', (event) => {
        x.value = event.clientX - svg.getBoundingClientRect().x;
      });
      style(svg, 'opacity', () => (day.value ? 0.5 : 1));
      const math = get('math') as Element as MathMLElement;
      style(math, 'opacity', () => (day.value ? 0.25 : 1));
      delegate(math, 'click', 'mi', (_event, match) => {
        day.value = match.textContent ?? '';
      });
      on(math, 'click', (event) => {
        x.value = event.detail;
      });
      text(get('output'), () => `${day.value} ${Math.round(x.value)}`);
    });
  });

  await page.getByRole('button', { name: 'Tuesday' }).click();
  await expect(page.getByRole('status')).toHaveText('Tuesday 75');
  await expect(page.locator('svg')).toHaveCSS('opacity', '0.5');
  await expect(page.locator('math')).toHaveCSS('opacity', '0.25');

  await page.getByText('y', { exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('y 1');
});
