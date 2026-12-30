import type { Locator, Page } from '@playwright/test';
import { DESKTOP, expect, open, test } from './site.ts';

test.use({ viewport: DESKTOP });

/** Stops each transition at its start, so that a slow computer cannot miss it. Only a skip ends it. */
const stopTransitions = (page: Page) =>
  page.addInitScript(() => {
    if (!('startViewTransition' in document)) return;
    const start = document.startViewTransition;
    document.startViewTransition = (...parameters) => {
      const transition = start.apply(document, parameters);
      const { dataset } = document.documentElement;
      transition.ready
        .then(() => {
          for (const animation of document.getAnimations()) animation.pause();
          dataset.transition = 'stopped';
        })
        .catch(() => {});
      transition.finished.finally(() => delete dataset.transition);
      return transition;
    };
  });

const stopped = (page: Page) => page.locator('html[data-transition="stopped"]');

/** Opens a page with a link of another page, and returns during the transition. */
async function follow(page: Page, from: string, link: string, title: string) {
  await stopTransitions(page);
  await open(page, from);
  await page.getByRole('link', { name: link, exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(stopped(page)).toBeAttached();
}

const openLanding = (page: Page) =>
  follow(page, '/guide', 'Swarupa, start page', 'The HTML keeps its form.');

/** Playwright waits until an element gets the click, but the pictures of the transition get it. */
async function moveTo(page: Page, target: Locator) {
  const { x, y } = await target.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
  await page.mouse.move(x, y);
}

test.describe('during the transition between two pages', () => {
  test.beforeEach(async ({ page, browserName }) => {
    const isSupported = await page.evaluate(() => 'startViewTransition' in document);
    test.skip(!isSupported, `${browserName} has no view transitions`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });

  const compare = (page: Page) => page.getByRole('link', { name: 'Compare libraries' });

  test('a click on a link opens its page', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, compare(page));
    await page.mouse.down();
    // A press alone does not end the transition.
    await page.waitForTimeout(200);
    await expect(stopped(page)).toBeAttached();
    await page.mouse.up();
    await expect(page).toHaveURL('/more/comparison');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comparison');
  });

  test('the parts of the page also move in a second navigation', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, compare(page));
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comparison');
    await expect(stopped(page)).toBeAttached();
    const parts = await page.evaluate(() =>
      document.getAnimations().map(({ effect }) => (effect as KeyframeEffect).pseudoElement),
    );
    for (const name of ['site-header', 'page-title', 'content']) {
      expect(parts).toContain(`::view-transition-group(${name})`);
    }
  });

  for (const button of ['left', 'middle'] as const) {
    test(`a click with the ${button} button opens the link when the transition ends before the release`, async ({
      page,
      context,
    }) => {
      await openLanding(page);
      await moveTo(page, compare(page));
      await page.mouse.down({ button });
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) animation.finish();
      });
      await expect(stopped(page)).not.toBeAttached();
      const opened = button === 'middle' ? context.waitForEvent('page') : page;
      await page.mouse.up({ button });
      await expect(await opened).toHaveURL('/more/comparison');
      expect(context.pages()).toHaveLength(button === 'middle' ? 2 : 1);
    });
  }

  test('a click on a link opens its page from a page without the header', async ({ page }) => {
    await follow(page, '/examples', 'Page header', 'How to fold a paper boat');
    await moveTo(page, page.getByRole('link', { name: 'Full-window examples' }));
    await page.mouse.down();
    await page.mouse.up();
    await expect(page).toHaveURL('/examples');
  });

  for (const [name, key, button] of [
    ['the Ctrl or Cmd key', 'ControlOrMeta', 'left'],
    ['the Shift key', 'Shift', 'left'],
    ['the middle button', '', 'middle'],
  ] as const) {
    test(`a click with ${name} opens the link in a new tab`, async ({ page, context }) => {
      await openLanding(page);
      await moveTo(page, compare(page));
      const opened = context.waitForEvent('page');
      if (key) await page.keyboard.down(key);
      await page.mouse.down({ button });
      await page.mouse.up({ button });
      if (key) await page.keyboard.up(key);
      await expect(await opened).toHaveURL('/more/comparison');
      await expect(page).toHaveURL('/');
      expect(context.pages()).toHaveLength(2);
    });
  }

  test('a click on a link to another site opens a new tab', async ({ page, context }) => {
    await context.route('https://github.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: 'GitHub' }),
    );
    await openLanding(page);
    await moveTo(page, page.getByRole('banner').getByRole('link', { name: /^GitHub/ }));
    const opened = context.waitForEvent('page');
    await page.mouse.down();
    await page.mouse.up();
    await expect(await opened).toHaveURL(/^https:\/\/github\.com\//);
    await expect(page).toHaveURL('/');
  });

  test('a press that opens the menu of the browser does not open the link', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, compare(page));
    await page.mouse.down();
    await page.evaluate(() =>
      document.documentElement.dispatchEvent(new Event('contextmenu', { bubbles: true })),
    );
    await page.mouse.up();
    await page.waitForTimeout(200);
    await expect(page).toHaveURL('/');
  });

  test('a press that moves off the link opens nothing', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, compare(page));
    await page.mouse.down();
    await moveTo(page, page.getByRole('main').getByRole('link', { name: 'Get started' }).first());
    await page.mouse.up();
    await expect(stopped(page)).not.toBeAttached();
    await page.waitForTimeout(200);
    await expect(page).toHaveURL('/');
  });

  test('a click on a button moves the focus as usual', async ({ page }) => {
    await openLanding(page);
    const button = page.getByRole('banner').getByRole('button', { name: 'Search' });
    await moveTo(page, button);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  });

  test('a click on a button does its work one time', async ({ page }) => {
    await openLanding(page);
    const theme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    const before = await theme();
    await moveTo(page, page.getByRole('button', { name: 'Toggle theme' }));
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.getByRole('banner').getByRole('status')).toHaveText(/theme$/);
    expect(await theme()).not.toBe(before);
    await expect(stopped(page)).not.toBeAttached();
  });

  for (const target of ['field', 'label'] as const) {
    test(`a click on a ${target} moves the focus to the field`, async ({ page }) => {
      await openLanding(page);
      const field = page.getByLabel('City', { exact: true });
      await moveTo(page, target === 'field' ? field : page.locator('label', { hasText: 'City' }));
      await page.mouse.down();
      await page.mouse.up();
      await expect(field).toBeFocused();
      await page.keyboard.type('an');
      await expect(field).toHaveValue(/an/);
    });
  }

  test('a click next to a link only ends the transition', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, page.getByRole('heading', { level: 1 }));
    await page.mouse.down();
    await page.mouse.up();
    await expect(stopped(page)).not.toBeAttached();
    await page.waitForTimeout(200);
    await expect(page).toHaveURL('/');
  });

  test('the second click of a double-click opens nothing', async ({ page }) => {
    await openLanding(page);
    await moveTo(page, compare(page));
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await page.waitForTimeout(200);
    await expect(stopped(page)).toBeAttached();
    await expect(page).toHaveURL('/');
  });
});
