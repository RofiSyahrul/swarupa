import { expect, test } from './library.ts';

test('getJson names each kind of root in the error for missing data', async ({ page, open }) => {
  await open('<week-chart class="wide">Loading</week-chart>');
  const messages = await page.evaluate(() => {
    const chart = document.querySelector('week-chart') as HTMLElement;
    return [chart, document, chart.attachShadow({ mode: 'open' })].map((root) => {
      try {
        return swarupa.getJson(root, 'week');
      } catch (error) {
        return (error as Error).message;
      }
    });
  });
  const missing = 'has no <script type="application/json" data-json="week"> with text';
  expect(messages).toEqual([
    `<week-chart class="wide"></week-chart> ${missing}`,
    `#document ${missing}`,
    `#document-fragment ${missing}`,
  ]);
});
