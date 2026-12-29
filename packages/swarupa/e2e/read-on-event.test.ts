import { expect, test } from './library.ts';

test('readOnEvent follows a media query, the window, the document and an element', async ({
  page,
  open,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await open(
    '<div style="height: 3000px"></div><details><summary>More</summary></details><output></output>',
  );
  await page.evaluate(() => {
    const { bindText, readOnEvent } = swarupa;
    const wide = matchMedia('(min-width: 60rem)');
    const details = document.querySelector('details') as HTMLDetailsElement;
    const signals = [
      readOnEvent(wide, 'change', () => (wide.matches ? 'wide' : 'narrow')),
      readOnEvent(window, 'resize', () => innerWidth),
      readOnEvent(document, 'scroll', () => (scrollY > 0 ? 'scrolled' : 'top')),
      readOnEvent(details, 'toggle', () => (details.open ? 'open' : 'closed')),
    ];
    bindText(document.querySelector('output') as Element, () =>
      signals.map(({ value }) => value).join(' '),
    );
  });
  const output = page.locator('output');
  await expect(output).toHaveText('narrow 800 top closed');
  await page.setViewportSize({ width: 1200, height: 600 });
  await expect(output).toHaveText('wide 1200 top closed');
  await page.getByText('More').click();
  await expect(output).toHaveText('wide 1200 scrolled open');
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(output).toHaveText('narrow 800 scrolled open');
});
