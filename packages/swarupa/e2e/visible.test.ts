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

/** The element `p` is 1,000 pixels below the top of the page. */
const LOW = `<style>body { margin: 0 }</style>
  <div style="height: 1000px"></div><p style="margin: 0; height: 60px"></p>${SPACE}`;
/** Scroll until this number of pixels of the element is above the bottom of the window. */
const showPixels = async (page: Page, pixels: number) => {
  await page.evaluate((y) => scrollTo(0, 1000 - innerHeight + y), pixels);
  await waitForObserver(page);
};

test('with a margin, onVisible waits for this distance, and runs one time', async ({
  page,
  open,
}) => {
  await open(LOW);
  await page.evaluate(() => {
    const element = document.querySelector('p') as HTMLElement;
    swarupa.onVisible(element, () => element.append('near '));
    swarupa.onVisible(element, () => element.append('far '), { margin: '0px 0px -40px 0px' });
  });
  const element = page.getByRole('paragraph');
  await waitForObserver(page);
  await expect(element).toHaveText('');
  await showPixels(page, 39);
  await expect(element).toHaveText('near');
  await showPixels(page, 41);
  await expect(element).toHaveText('near far');
  await showPixels(page, -100);
  await showPixels(page, 41);
  await expect(element).toHaveText('near far');
});

test('with a margin, an element that is taller than the window comes into view', async ({
  page,
  open,
}) => {
  await open(`${SPACE}<p style="height: 20000px"></p>`);
  await page.evaluate(() => {
    const element = document.querySelector('p') as HTMLElement;
    swarupa.onVisible(element, () => element.append('Visible'), { margin: '-40px 0px' });
  });
  await waitForObserver(page);
  await expect(page.getByRole('paragraph')).toHaveText('');
  await page.evaluate(() => scrollTo(0, 3500));
  await expect(page.getByRole('paragraph')).toHaveText('Visible');
});

test('readVisible follows an element that enters and leaves the view', async ({ page, open }) => {
  await open(`${LOW}<output></output>`);
  await page.evaluate(() => {
    const { bindText, readVisible } = swarupa;
    const element = document.querySelector('p') as HTMLElement;
    const near = readVisible(element);
    const far = readVisible(element, { margin: '0px 0px -40px 0px' });
    bindText(document.querySelector('output') as Element, () => `${near.value} ${far.value}`);
  });
  const output = page.locator('output');
  await expect(output).toHaveText('false false');
  await showPixels(page, 20);
  await expect(output).toHaveText('true false');
  await showPixels(page, 50);
  await expect(output).toHaveText('true true');
  await showPixels(page, -100);
  await expect(output).toHaveText('false false');
  await showPixels(page, 50);
  await expect(output).toHaveText('true true');
});

test('a second signal gets its value for an element that is in view already', async ({
  page,
  open,
}) => {
  await open('<p>One</p><output></output>');
  const follow = () =>
    page.evaluate(() => {
      const isInView = swarupa.readVisible(document.querySelector('p') as Element);
      const output = document.querySelector('output') as Element;
      swarupa.effect(() => {
        if (isInView.value) output.append('visible ');
      });
    });
  await follow();
  await expect(page.locator('output')).toHaveText('visible');
  await follow();
  await expect(page.locator('output')).toHaveText('visible visible');
});

test('an invalid margin stops only its own component', async ({ page, open }) => {
  await open('<bad-margin></bad-margin><good-part></good-part>');
  const message = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        addEventListener(
          'error',
          (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();
            resolve(String(event.error));
          },
          { capture: true, once: true },
        );
        const { define, onVisible } = swarupa;
        define('bad-margin', ({ host }) => {
          onVisible(host, () => {}, { margin: '40' });
        });
        define('good-part', ({ host }) => host.append('Works'));
      }),
  );
  expect(message).toContain('rootMargin');
  await expect(page.locator('good-part')).toHaveText('Works');
});
