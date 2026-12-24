import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

const defineShowText = () => {
  const { define, onVisible } = swarupa;
  define('show-text', ({ host }) => {
    // The space separates the words if the function runs two times.
    onVisible(host, () => host.append('Visible '));
  });
};

/** Wait until the browser looked at the position of each element. */
const waitForObserver = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const observer = new IntersectionObserver(() => {
          observer.disconnect();
          resolve();
        });
        observer.observe(document.body);
      }),
  );

const SPACE = '<div style="height: 3000px"></div>';

test('onVisible waits until the user scrolls to the element, and runs one time', async ({
  page,
  open,
}) => {
  await open(`${SPACE}<show-text></show-text>${SPACE}`);
  await page.evaluate(defineShowText);
  await waitForObserver(page);
  const element = page.locator('show-text');
  await expect(element).toHaveText('');

  await page.evaluate(() => scrollTo(0, 2800));
  await expect(element).toHaveText('Visible');

  await page.evaluate(() => scrollTo(0, 0));
  await waitForObserver(page);
  await page.evaluate(() => scrollTo(0, 2800));
  await waitForObserver(page);
  await expect(element).toHaveText('Visible');
});

test('onVisible runs for an element that is much taller than the screen', async ({
  page,
  open,
}) => {
  await open(`${SPACE}<show-text style="display: block; height: 20000px"></show-text>`);
  await page.evaluate(defineShowText);
  await waitForObserver(page);
  await expect(page.locator('show-text')).toHaveText('');
  await page.evaluate(() => scrollTo(0, 2400));
  await expect(page.locator('show-text')).toHaveText('Visible');
});

test('onVisible does not run after its component leaves the page', async ({ page, open }) => {
  await open(`<load-more></load-more>${SPACE}<p>End: </p>`);
  await page.evaluate(() => {
    const { define, onVisible } = swarupa;
    const end = document.querySelector('p') as HTMLElement;
    define('load-more', () => {
      onVisible(end, () => end.append('component'));
    });
  });
  await page.evaluate(() => {
    document.querySelector('load-more')?.remove();
    const end = document.querySelector('p') as HTMLElement;
    swarupa.onVisible(end, () => end.append('page'));
  });
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.getByRole('paragraph')).toHaveText('End: page');
});
