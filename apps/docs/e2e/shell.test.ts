import type { Page } from '@playwright/test';
import { DESKTOP, expect, open, PHONE, test, waitForExample } from './site.ts';

const guide = '/start/getting-started';
const api = '/api/setup/define';
const RESULTS = /^\d+ results$/;
const focused = (page: Page) => page.locator(':focus');
const searchButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Search', exact: true });
const themeOf = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);

test.describe('the search', () => {
  test('a keyboard opens it, moves in the results and opens a page', async ({ page }) => {
    await open(page, '/');
    await page.keyboard.press('ControlOrMeta+k');
    const dialog = page.getByRole('dialog', { name: 'Search' });
    const field = dialog.getByRole('searchbox', { name: 'Search the documentation' });
    await expect(field).toBeFocused();
    await page.keyboard.type('save-button');
    const results = dialog.getByRole('link');
    await expect(dialog.getByRole('status')).toHaveText(RESULTS);
    const count = await results.count();
    expect(count).toBeGreaterThan(1);
    await expect(dialog.getByRole('status')).toHaveText(`${count} results`);
    const second = (await results.nth(1).getAttribute('href')) ?? '';

    await page.keyboard.press('ArrowDown');
    await expect(results.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(results.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(field).toBeFocused();
    await results.last().focus();
    await page.keyboard.press('ArrowDown');
    await expect(results.last()).toBeFocused();

    await field.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(second);
    await expect(dialog).toBeHidden();
  });

  test('Enter in the field opens the best result, also before the results are visible', async ({
    page,
  }) => {
    await open(page, '/');
    await searchButton(page).click();
    await page.keyboard.type('define');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(api);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('define()');
  });

  test('Escape closes it, and the focus goes back to the button', async ({ page }) => {
    await open(page, '/');
    await searchButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(searchButton(page)).toBeFocused();
  });

  test('it says that there is no result, and an empty field has no message', async ({ page }) => {
    await open(page, '/');
    await searchButton(page).click();
    const status = page.getByRole('dialog').getByRole('status');
    await page.keyboard.type('zebra');
    await expect(status).toHaveText('No results');
    await page.getByRole('searchbox').fill('');
    await expect(status).toHaveText('');
  });

  test('it says that it does not work, and works again later', async ({ page, errors }) => {
    await open(page, '/');
    await page.route('**/search.json*', (route) => route.abort());
    await searchButton(page).click();
    const dialog = page.getByRole('dialog');
    await page.keyboard.type('define');
    await expect(dialog.getByRole('status')).toHaveText(
      'The search does not work now. Try again later.',
    );
    await page.unroute('**/search.json*');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(api);
    errors.length = 0;
  });

  test('a new search stops the request of the old one', async ({ page }) => {
    await open(page, '/');
    // The first answer never comes.
    await page.route('**/search.json?query=form', () => {});
    await searchButton(page).click();
    const field = page.getByRole('searchbox');
    const requested = page.waitForRequest('**/search.json?query=form');
    const stopped = page.waitForEvent('requestfailed');
    await field.fill('form');
    await requested;
    await field.fill('zebra');
    expect((await stopped).url()).toMatch(/query=form$/);
    await expect(page.getByRole('dialog').getByRole('status')).toHaveText('No results');
  });

  test('an error goes away when the reader empties the field', async ({ page, errors }) => {
    await open(page, '/');
    await page.route('**/search.json*', (route) => route.abort());
    await searchButton(page).click();
    const status = page.getByRole('dialog').getByRole('status');
    await page.keyboard.type('define');
    await expect(status).toContainText('does not work');
    await page.getByRole('searchbox').fill('');
    await expect(status).toHaveText('');
    errors.length = 0;
  });

  test('Enter opens no page when the reader closes the search before the answer', async ({
    page,
  }) => {
    await open(page, '/');
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/search.json*', async (route) => {
      await released;
      await route.continue();
    });
    await searchButton(page).click();
    await page.keyboard.type('define');
    const answer = page.waitForResponse('**/search.json*');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    release();
    await (await answer).finished();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL('/');
  });

  test('a selection with the mouse that ends outside does not close it', async ({ page }) => {
    await open(page, '/');
    await searchButton(page).click();
    const dialog = page.getByRole('dialog');
    const box = await page.getByRole('searchbox').boundingBox();
    if (!box) throw new Error('The field has no box');
    await page.mouse.move(box.x + 60, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(5, 500);
    await page.mouse.up();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 500);
    await expect(dialog).toBeHidden();
  });

  test('an old answer does not replace a new one', async ({ page }) => {
    await open(page, '/');
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/search.json*', async (route) => {
      if (route.request().postData()?.includes('zebra')) await released;
      await route.continue();
    });
    await searchButton(page).click();
    const oldAnswer = page.waitForResponse((response) =>
      Boolean(response.request().postData()?.includes('zebra')),
    );
    const oldRequest = page.waitForRequest((request) =>
      Boolean(request.postData()?.includes('zebra')),
    );
    await page.getByRole('searchbox').fill('zebra');
    await oldRequest;
    await page.getByRole('searchbox').fill('define');
    const status = page.getByRole('dialog').getByRole('status');
    await expect(status).toHaveText(RESULTS);
    release();
    await (await oldAnswer).finished();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await expect(status).toHaveText(RESULTS);
  });
});

test.describe('the menu on a phone', () => {
  test.use({ viewport: PHONE });

  test('a keyboard opens and closes it, and it has the pages of the section', async ({ page }) => {
    await open(page, guide);
    const button = page.getByRole('button', { name: 'Menu' });
    const main = page.getByRole('navigation', { name: 'Main' });
    const section = page.getByRole('navigation', { name: 'Section' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(main).toBeHidden();
    await expect(section).toBeHidden();

    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(main).toBeVisible();
    await expect(section.getByRole('link', { name: 'Getting started' })).toBeVisible();

    await main.getByRole('link', { name: 'GitHub' }).focus();
    await page.keyboard.press('Escape');
    await expect(main).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('its icon is a cross only while it is open', async ({ page }) => {
    await open(page, guide);
    const button = page.getByRole('button', { name: 'Menu' });
    const cross = button.locator('.lucide-x');
    const menu = button.locator('.lucide-menu');
    await expect(menu).toBeVisible();
    await expect(cross).toBeHidden();
    await button.click();
    await expect(menu).toBeHidden();
    await expect(cross).toBeVisible();
  });

  test('the search closes the menu', async ({ page }) => {
    await open(page, guide);
    const main = page.getByRole('navigation', { name: 'Main' });
    for (const openSearch of [
      () => searchButton(page).click(),
      () => page.keyboard.press('ControlOrMeta+k'),
    ]) {
      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(main).toBeVisible();
      await openSearch();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(main).toBeHidden();
    }
  });

  test('it closes when the reader opens a page', async ({ page }) => {
    await open(page, guide);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('link', { name: 'API', exact: true }).click();
    await expect(page).toHaveURL('/api');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Section' })).toBeHidden();
  });
});

test.describe('the theme button', () => {
  test('it changes the theme, says the result, and the browser remembers it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, '/');
    const button = page.getByRole('button', { name: 'Toggle theme' });
    const status = page.getByRole('banner').getByRole('status');
    await expect(button).toHaveCSS('color', 'rgb(163, 82, 0)');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Dark theme');
    await expect(button).toHaveCSS('color', 'rgb(169, 189, 240)');
    expect(await themeOf(page)).toBe('dark');

    await page.getByRole('link', { name: 'Guide', exact: true }).click();
    await expect(page).toHaveURL('/guide');
    expect(await themeOf(page)).toBe('dark');
    await page.reload();
    expect(await themeOf(page)).toBe('dark');

    await button.click();
    await expect(status).toHaveText('Light theme');
    expect(await themeOf(page)).toBe('light');
  });

  test('a choice also changes the other open tabs', async ({ page, context }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, '/');
    const other = await context.newPage();
    await other.emulateMedia({ colorScheme: 'light' });
    await open(other, '/guide');
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect.poll(() => themeOf(other)).toBe('dark');
    // Only the tab of the click says the result.
    await expect(other.getByRole('banner').getByRole('status')).toHaveText('');
    await other.getByRole('button', { name: 'Toggle theme' }).click();
    await expect.poll(() => themeOf(page)).toBe('light');
  });

  test('it works until the page closes when the browser blocks the storage', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('The storage is blocked', 'SecurityError');
        },
      });
    });
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, '/');
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect(page.getByRole('banner').getByRole('status')).toHaveText('Dark theme');
    await page.getByRole('link', { name: 'Guide', exact: true }).click();
    await expect(page).toHaveURL('/guide');
    expect(await themeOf(page)).toBe('dark');
    // Without a saved choice, the page follows the system.
    await page.reload();
    expect(await themeOf(page)).toBe('light dark');
  });

  test('without a choice, the page follows the system', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page, '/');
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    expect(await themeOf(page)).toBe('light');
  });
});

test.describe('a navigation', () => {
  test.use({ viewport: DESKTOP });

  test('it keeps the header, marks the new page and announces its title', async ({ page }) => {
    await open(page, '/guide');
    const main = page.getByRole('navigation', { name: 'Main' });
    await expect(main.getByRole('link', { name: 'Guide' })).toHaveAttribute('aria-current', 'page');
    const header = await page.getByRole('banner').elementHandle();
    const footer = await page.getByRole('contentinfo').elementHandle();
    const button = await page.getByRole('button', { name: 'Toggle theme' }).elementHandle();

    await main.getByRole('link', { name: 'API' }).click();
    await expect(page).toHaveURL('/api');
    await expect(main.getByRole('link', { name: 'API' })).toHaveAttribute('aria-current', 'page');
    await expect(main.getByRole('link', { name: 'Guide' })).not.toHaveAttribute('aria-current');
    await expect(page.locator('.astro-route-announcer')).toContainText('API | Swarupa');
    // The same elements are on the page, so there was no full load and no new header.
    expect(await header?.evaluate((element) => element.isConnected)).toBe(true);

    expect(await footer?.evaluate((element) => element.isConnected)).toBe(true);

    // Its components still work, and only one time for each click.
    const dark = await themeOf(page);
    await button?.click();
    await expect(page.getByRole('banner').getByRole('status')).toHaveText(/theme$/);
    expect(await themeOf(page)).not.toBe(dark);

    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.type('define');
    await expect(page.getByRole('dialog').getByRole('status')).toHaveText(RESULTS);
    await page.keyboard.press('Escape');

    await page.goBack();
    await expect(page).toHaveURL('/guide');
    await expect(main.getByRole('link', { name: 'Guide' })).toHaveAttribute('aria-current', 'page');
  });

  test('the left menu stays in a section, and only its mark moves', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 500 });
    await open(page, api);
    const menu = page.locator('section-menu');
    const element = await menu.elementHandle();
    await menu.evaluate((area) => area.scrollTo(0, 150));
    await menu.getByRole('link', { name: 'signal()', exact: true }).click();
    await expect(page).toHaveURL('/api/signals/signal');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('signal()');
    const marked = menu.locator('a[aria-current]');
    const expectFullMark = async (name: string) => {
      await expect(marked).toHaveText(name);
      await expect(marked).toBeInViewport({ ratio: 1 });
    };
    await expect(marked).toHaveText('signal()');
    expect(await menu.evaluate((area) => area.scrollTop)).toBe(150);
    expect(await element?.evaluate((area) => area.isConnected)).toBe(true);

    // The mark goes out of the visible part, so the menu scrolls to it.
    await menu.evaluate((area) => area.scrollTo(0, 0));
    await page.getByRole('main').getByRole('link', { name: 'readFromParent()' }).first().click();
    await expectFullMark('readFromParent()');

    // Playwright scrolls the menu before a click. These navigations do not click in it.
    await menu.evaluate((area) => area.scrollTo(0, area.scrollHeight));
    await page.goBack();
    await expectFullMark('signal()');
    await menu.evaluate((area) => area.scrollTo(0, 0));
    await page.goForward();
    await expectFullMark('readFromParent()');

    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Guide' })
      .click();
    await expect(page).toHaveURL('/guide');
    await expect(menu).toHaveCount(0);
    await page.getByRole('main').getByRole('link', { name: 'Getting started' }).click();
    await expect(page).toHaveURL(guide);
    await expect(marked).toHaveText('Getting started');
    expect(await element?.evaluate((area) => area.isConnected)).toBe(false);
  });

  test.describe('with the texts of the links', () => {
    /** The text of the element that has the name of the title, before and after the swap. */
    const watchTitle = (page: Page) =>
      page.evaluate(() => {
        const named = () =>
          [...document.querySelectorAll<HTMLElement>('a, h1, h2, h3, [data-title]')]
            .filter(
              (element) =>
                element.checkVisibility() &&
                getComputedStyle(element).viewTransitionName === 'page-title',
            )
            .map(
              (element) =>
                `${element.closest('a') ? 'link' : 'title'}: ${element.textContent?.trim()}`,
            );
        const seen: string[][] = [];
        Object.assign(window, { seen });
        const start = document.startViewTransition;
        document.startViewTransition = (...parameters) => {
          seen.push(named());
          const transition = start.apply(document, parameters);
          transition.ready.then(() => seen.push(named())).catch(() => seen.push(['failed']));
          // The page removes the names at the same moment.
          transition.finished.finally(() => setTimeout(() => seen.push(named())));
          return transition;
        };
      });
    const seenIn = async (page: Page, count: number) => {
      const read = () => page.evaluate(() => (window as unknown as { seen: string[][] }).seen);
      await expect.poll(async () => (await read()).length).toBe(count);
      return read();
    };

    test.beforeEach(async ({ page, browserName }) => {
      await open(page, '/');
      const isSupported = await page.evaluate(() => 'startViewTransition' in document);
      test.skip(!isSupported, `${browserName} has no view transitions`);
    });

    test('the text of a link moves to the title, and back again', async ({ page }) => {
      await watchTitle(page);
      await page.getByRole('main').getByRole('link', { name: 'define()' }).click();
      await expect(page).toHaveURL(api);
      const title = ['title: define()'];
      expect(await seenIn(page, 3)).toEqual([['link: define()'], title, title]);

      await page.goBack();
      await expect(page).toHaveURL('/');
      const landing = ['title: The HTML keeps its form.'];
      expect((await seenIn(page, 6)).slice(3)).toEqual([title, ['link: define()'], landing]);
    });

    test('the forward button of the browser moves the text of the link too', async ({ page }) => {
      await page.getByRole('main').getByRole('link', { name: 'define()' }).click();
      await expect(page).toHaveURL(api);
      await page.goBack();
      // The address changes before the page.
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('The HTML keeps its form.');
      await expect(page.getByRole('main').getByRole('link', { name: 'define()' })).toBeInViewport();
      await watchTitle(page);
      await page.goForward();
      await expect(page).toHaveURL(api);
      const title = ['title: define()'];
      expect(await seenIn(page, 3)).toEqual([['link: define()'], title, title]);
    });

    test('the title moves back to the link that the reader selected', async ({ page }) => {
      const main = page.getByRole('navigation', { name: 'Main' });
      await main.getByRole('link', { name: 'API' }).click();
      await expect(page).toHaveURL('/api');
      await watchTitle(page);
      await page.goBack();
      await expect(page).toHaveURL('/');
      expect((await seenIn(page, 3))[1]).toEqual(['link: API']);

      // The text and the menu have a link to this page.
      await page.goto(guide);
      const menu = page.getByRole('navigation', { name: 'Section' });
      await menu.getByRole('link', { name: 'Components' }).click();
      await expect(page).toHaveURL('/guide/components');
      await watchTitle(page);
      await page.goBack();
      await expect(page).toHaveURL(guide);
      const title = ['title: Components'];
      expect((await seenIn(page, 3)).slice(0, 2)).toEqual([title, ['link: Components']]);
    });

    test.describe('on a phone', () => {
      test.use({ viewport: PHONE });

      test('a link in the panel moves, and the title does not move back to a closed panel', async ({
        page,
      }) => {
        const link = page.getByRole('main').getByRole('link', { name: 'define()' });
        await expect(link).not.toBeInViewport();
        await watchTitle(page);
        await page.getByRole('button', { name: 'Menu' }).click();
        await page.getByRole('link', { name: 'API', exact: true }).click();
        await expect(page).toHaveURL('/api');
        const title = ['title: API'];
        expect(await seenIn(page, 3)).toEqual([['link: API'], title, title]);
        await page.goBack();
        await expect(page).toHaveURL('/');
        const landing = ['title: The HTML keeps its form.'];
        expect((await seenIn(page, 6)).slice(3)).toEqual([title, landing, landing]);
      });

      test('the title does not move to a link that the header covers', async ({ page }) => {
        const link = page.getByRole('main').getByRole('link', { name: 'define()' });
        await link.evaluate((element) => scrollBy(0, element.getBoundingClientRect().top - 20));
        await page.keyboard.press('ControlOrMeta+k');
        await page.keyboard.type('define');
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(api);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('define()');
        await watchTitle(page);
        await page.goBack();
        await expect(page).toHaveURL('/');
        expect((await seenIn(page, 3))[1]).toEqual(['title: The HTML keeps its form.']);
        const { top, bottom } = await link.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom };
        });
        expect(top).toBeGreaterThan(0);
        expect(bottom).toBeLessThan(60);
      });
    });

    for (const viewport of [PHONE, DESKTOP]) {
      test(`a link in the left menu moves at ${viewport.width} px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto(guide);
        await waitForExample(page, 'save-button');
        await watchTitle(page);
        if (viewport === PHONE) await page.getByRole('button', { name: 'Menu' }).click();
        const menu = page.getByRole('navigation', { name: 'Section' });
        await menu.getByRole('link', { name: 'Forms' }).click();
        await expect(page).toHaveURL('/guide/forms');
        const title = ['title: Forms'];
        expect(await seenIn(page, 3)).toEqual([['link: Forms'], title, title]);
      });
    }

    test('a link to a section of another page moves to its heading', async ({ page }) => {
      await page.goto('/more/limits');
      await watchTitle(page);
      await page.getByRole('link', { name: 'file inputs' }).click();
      await expect(page).toHaveURL('/guide/forms#a-file-input');
      expect((await seenIn(page, 3)).slice(0, 2)).toEqual([
        ['link: file inputs'],
        ['title: A file input'],
      ]);
      await page.goBack();
      await expect(page).toHaveURL('/more/limits');
      expect((await seenIn(page, 6)).slice(3, 5)).toEqual([
        ['title: A file input'],
        ['link: file inputs'],
      ]);
    });

    test('a link in the same page only scrolls', async ({ page }) => {
      await page.goto('/more/how-it-works');
      await watchTitle(page);
      const text = page.getByRole('article');
      await text.getByRole('link', { name: 'scope', exact: true }).click();
      await expect(page).toHaveURL('/more/how-it-works#scopes');
      await expect(page.locator('#scopes')).toBeInViewport();
      await text.getByRole('link', { name: 'link', exact: true }).click();
      await expect(page).toHaveURL('/more/how-it-works#links');
      await page.waitForTimeout(200);
      expect(await seenIn(page, 0)).toEqual([]);
    });

    test('"Get started" and a link in a text move too', async ({ page }) => {
      await watchTitle(page);
      await page.getByRole('link', { name: 'Get started' }).first().click();
      await expect(page).toHaveURL(guide);
      expect((await seenIn(page, 3))[0]).toEqual(['link: Get started']);
      await page.getByRole('main').getByRole('link', { name: 'define()' }).click();
      await expect(page).toHaveURL(api);
      expect((await seenIn(page, 6))[3]).toEqual(['link: define()']);
    });

    test('a result of the search moves too', async ({ page }) => {
      await watchTitle(page);
      await searchButton(page).click();
      await page.keyboard.type('save-button');
      await page.getByRole('dialog').getByRole('link', { name: 'Getting started' }).click();
      await expect(page).toHaveURL(guide);
      const title = ['title: Getting started'];
      expect(await seenIn(page, 3)).toEqual([['link: Getting started'], title, title]);
      await expect(page.getByRole('dialog')).toBeHidden();
    });

    test('a navigation that a newer one replaces does not move its link', async ({ page }) => {
      await watchTitle(page);
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(`**${api}`, async (route) => {
        await released;
        await route.continue().catch(() => {});
      });
      await page.getByRole('main').getByRole('link', { name: 'define()' }).click();
      await page.getByRole('link', { name: 'Get started' }).first().click();
      release();
      await expect(page).toHaveURL(guide);
      const title = ['title: Getting started'];
      expect(await seenIn(page, 3)).toEqual([['link: Get started'], title, title]);
    });

    test('a link in the header moves, and the logo does not', async ({ page }) => {
      await watchTitle(page);
      await page.getByRole('link', { name: 'Guide', exact: true }).click();
      await expect(page).toHaveURL('/guide');
      const title = ['title: Guide'];
      expect(await seenIn(page, 3)).toEqual([['link: Guide'], title, title]);
      await page.getByRole('link', { name: 'Swarupa, start page' }).click();
      await expect(page).toHaveURL('/');
      expect((await seenIn(page, 6))[3]).toEqual(title);
    });
  });

  test('the title moves, and nothing moves for a reader who prefers less motion', async ({
    page,
    browserName,
  }) => {
    /** The names of the parts that move during a navigation from a page of the guide to a page of the API. */
    async function movedParts() {
      await open(page, guide);
      const moved = page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            let names = '';
            let isReady = false;
            let isStarted = false;
            const start = document.startViewTransition;
            document.startViewTransition = (...parameters) => {
              isStarted = true;
              const transition = start.apply(document, parameters);
              // The animations exist from this moment.
              transition.ready
                .then(() => {
                  isReady = true;
                  names = document
                    .getAnimations()
                    .map(({ effect }) => (effect as KeyframeEffect | null)?.pseudoElement ?? '')
                    .join(' ');
                })
                .catch(() => {});
              transition.finished.finally(() => resolve(isReady ? names : 'failed'));
              return transition;
            };
            // Without a transition, the new page is complete at this event.
            document.addEventListener('astro:page-load', () => {
              if (!isStarted) resolve(names);
            });
          }),
      );
      await page.getByRole('main').getByRole('link', { name: 'define()' }).click();
      await expect(page).toHaveURL(api);
      return moved;
    }

    const isSupported = await page.evaluate(() => 'startViewTransition' in document);
    test.skip(!isSupported, `${browserName} has no view transitions`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const moved = await movedParts();
    expect(moved).toContain('page-title');
    expect(moved).toContain('page-menu');
    expect(moved).toContain('page-sections');
    // The text of the link is visible at the start, and the title at the end.
    expect(moved).toContain('::view-transition-old(page-title)');
    expect(moved).toContain('::view-transition-new(page-title)');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await movedParts()).toBe('');
  });

  test('the first Tab key goes to the link that skips the header', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari moves to links only with a setting of macOS');
    await open(page, guide);
    await page.keyboard.press('Tab');
    await expect(focused(page)).toHaveText('Skip to the content');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});
