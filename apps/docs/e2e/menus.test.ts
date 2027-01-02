import type { Locator, Page } from '@playwright/test';
import { DESKTOP, expect, open, PHONE, test } from './site.ts';

const TABLET = { width: 1000, height: 800 };
/** A long page with more sections than fit on a low screen. */
const LONG = '/api/page/each';
/** A page near the end of the left menu, and a section near the end of its page menu. */
const LOW_MARKS = '/api/shared-values/share-with-children';
/** Both menus of this page are longer than this window. */
const LOW = { width: 1440, height: 220 };

const header = (page: Page) => page.locator('site-header');
const bar = (page: Page) => page.locator('page-menu');
const barButton = (page: Page) => page.getByRole('button', { name: 'On this page' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });
const sections = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
const currentSection = (page: Page) => page.locator('page-menu li a[aria-current]');
const pages = (page: Page) => page.getByRole('navigation', { name: 'Section' });
const currentPage = (page: Page) => pages(page).locator('a[aria-current]');

const scrollPageTo = (page: Page, top: number) => page.evaluate((y) => scrollTo(0, y), top);
const scrollToEnd = (page: Page) => scrollPageTo(page, 1e6);
/** Puts the section `Details` a bit above its position, so a small scroll does not change the mark. */
const scrollToDetails = async (page: Page) => {
  const top = await page.locator('h2#details').evaluate((heading) => {
    heading.scrollIntoView();
    scrollBy(0, 40);
    return scrollY;
  });
  await expect(currentSection(page)).toHaveText('Details');
  return top;
};
/** The two elements that scroll. */
const menuAreas = (page: Page) => [page.locator('section-menu'), sections(page)];
/** Waits until the menus had the time to follow a change of the window. */
const waitForMenus = (page: Page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
const setHeight = async (page: Page, height: number) => {
  await page.setViewportSize({ width: 1440, height });
  await page.waitForFunction((value) => innerHeight === value, height);
  await waitForMenus(page);
};
const topOf = async (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().top));
/** The height that the header and the bar cover. */
const coveredBy = (width: number) => (width > 1080 ? 76 : width > 860 ? 120 : 104);

for (const viewport of [PHONE, TABLET, DESKTOP]) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });
    const isWide = viewport.width > 1080;

    test('the header stays at the top, and gets a shadow after the reader scrolls', async ({
      page,
    }) => {
      await open(page, LONG);
      await expect(header(page)).toHaveCSS('box-shadow', 'none');
      await scrollToEnd(page);
      await expect(header(page)).not.toHaveCSS('box-shadow', 'none');
      const box = await header(page).boundingBox();
      expect(box).toEqual({
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.width > 860 ? 76 : 60,
      });
      await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeInViewport();
      await scrollPageTo(page, 0);
      await expect(header(page)).toHaveCSS('box-shadow', 'none');
    });

    test('a link to a section puts its heading below the header and the bar', async ({ page }) => {
      await open(page, LONG);
      const names = await page.locator('page-menu li a').allTextContents();
      expect(names.length).toBeGreaterThan(3);
      for (let index = 0; index < names.length; index++) {
        if (!isWide) await barButton(page).click();
        const link = page
          .getByRole('navigation', { name: 'On this page' })
          .getByRole('link')
          .nth(index);
        await link.click();
        // The panel is closed now, so its links have no role.
        await expect(currentSection(page)).toHaveCount(1);
        await expect(currentSection(page)).toHaveText(names[index] ?? '');
        const id = (await currentSection(page).getAttribute('href')) ?? '';
        expect(await topOf(page, id)).toBeGreaterThanOrEqual(coveredBy(viewport.width));
        await expect(page.locator(id)).toBeInViewport();
      }
    });

    test('an address with a section opens below the header and the bar', async ({ page }) => {
      await open(page, `${LONG}#example`);
      await expect.poll(() => topOf(page, '#example')).toBe(coveredBy(viewport.width) + 16);
    });

    test('an element that gets the focus is not behind the header or the bar', async ({ page }) => {
      await open(page, LONG);
      const stops = page.locator('article :is(a[href], button, input, [tabindex="0"]):visible');
      await scrollToEnd(page);
      await stops.last().focus();
      /** The place of the element with the focus, or undefined outside the text. */
      const bottomOfFocus = () =>
        page.evaluate(() => {
          const { activeElement } = document;
          if (!activeElement?.closest('article')) return undefined;
          return activeElement.getBoundingClientRect().bottom;
        });
      const count = await stops.count();
      for (let step = 1; step < count; step++) {
        await page.keyboard.press('Shift+Tab');
        if ((await bottomOfFocus()) === undefined) break;
        // WebKit on Linux can scroll a moment after the focus moved.
        await expect.poll(bottomOfFocus).toBeGreaterThan(coveredBy(viewport.width));
      }
    });

    test('the marked section follows the reader', async ({ page }) => {
      await open(page, LONG);
      await expect(currentSection(page)).toHaveCount(0);
      const place = await topOf(page, '#the-html');
      await scrollPageTo(page, place - coveredBy(viewport.width) - 16);
      await expect(currentSection(page)).toHaveText('The HTML');
      if (!isWide) await expect(barButton(page)).toHaveText(/^\s*On this page\s+The HTML\s*$/);
      await scrollToEnd(page);
      await expect(currentSection(page)).toHaveText('Limits');
    });
  });
}

test('a link to a section at the end of the page marks it, also without a scroll', async ({
  page,
}) => {
  // The last two sections and the end of the page must fit on the screen.
  await page.setViewportSize({ ...DESKTOP, height: 1200 });
  await open(page, LONG);
  await scrollToEnd(page);
  await expect(currentSection(page)).toHaveText('Limits');
  const top = await page.evaluate(() => scrollY);
  for (const name of ['Details', 'Limits']) {
    await sections(page).getByRole('link', { name, exact: true }).click();
    await expect(currentSection(page)).toHaveText(name);
    expect(await page.evaluate(() => scrollY)).toBe(top);
  }
});

test.describe('the link to the top', () => {
  const toTop = (page: Page) => page.getByRole('link', { name: 'Back to top' });
  const readTop = (page: Page) => page.evaluate(() => scrollY);

  test('it is there only while the title is out of view, for the mouse and the keyboard', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, LONG);
    await expect(toTop(page)).toBeHidden();
    await scrollPageTo(page, 900);
    await expect(toTop(page)).toBeVisible();
    await toTop(page).click();
    await expect.poll(() => readTop(page)).toBe(0);
    await expect(toTop(page)).toBeHidden();

    await scrollPageTo(page, 900);
    await expect(toTop(page)).toBeVisible();
    await toTop(page).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => readTop(page)).toBe(0);
    await expect(toTop(page)).toBeHidden();
  });

  test('its icon is next to its text', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, LONG);
    await scrollPageTo(page, 900);
    const height = async (link: Locator) => (await link.boundingBox())?.height ?? 0;
    const section = sections(page).getByRole('link', { name: 'Limits' });
    expect(Math.abs((await height(toTop(page))) - (await height(section)))).toBeLessThan(4);
  });

  test('it uses the height of the bar after a change of the width', async ({ page }) => {
    await page.setViewportSize(TABLET);
    await open(page, LONG);
    await page.setViewportSize(DESKTOP);
    await waitForMenus(page);
    // The bar of the narrow window covered this place, but the header of the wide one does not.
    await page.locator('h1').evaluate((title) => {
      scrollBy(0, title.getBoundingClientRect().bottom - 110);
    });
    await waitForMenus(page);
    await expect(toTop(page)).toBeHidden();
    await page.evaluate(() => scrollBy(0, 40));
    await expect(toTop(page)).toBeVisible();
  });

  /** The link can be visible for only one frame, which an assertion does not see. */
  const recordFlash = (page: Page) =>
    page.addInitScript(() => {
      const look = () => {
        const link = document.querySelector('.to-top');
        if (link && getComputedStyle(link).visibility === 'visible') {
          document.documentElement.dataset.flash = 'true';
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });

  test('it does not appear for a moment when the page loads', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await recordFlash(page);
    await open(page, LONG);
    await page.waitForTimeout(500);
    await expect(page.locator('html')).not.toHaveAttribute('data-flash');
    await expect(toTop(page)).toBeHidden();
  });

  test('it does not appear when the browser says late what is in view', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    // On a busy computer, the first answer can take this long.
    await page.addInitScript(() => {
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          super((entries, observer) => setTimeout(callback, 600, entries, observer), options);
        }
      };
    });
    await recordFlash(page);
    await open(page, LONG);
    await page.waitForTimeout(1000);
    await expect(page.locator('html')).not.toHaveAttribute('data-flash');
    await expect(toTop(page)).toBeHidden();
  });

  test('it does not appear on the next page after the reader scrolled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize(DESKTOP);
    await open(page, LONG);
    await scrollPageTo(page, 900);
    await expect(toTop(page)).toBeVisible();
    await page.evaluate(() => {
      const oldLink = document.querySelector('.to-top');
      const look = () => {
        const link = document.querySelector('.to-top');
        if (link && link !== oldLink && getComputedStyle(link).visibility === 'visible') {
          document.body.dataset.flash = 'true';
        }
        requestAnimationFrame(look);
      };
      look();
    });
    await pages(page).getByRole('link', { name: 'bindClass()' }).click();
    await expect(page.locator('h1')).toHaveText('bindClass()');
    await page.waitForTimeout(500);
    await expect(page.locator('body')).not.toHaveAttribute('data-flash');
    await expect(toTop(page)).toBeHidden();
  });

  test('on a phone, it is in the panel and closes it', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, LONG);
    await scrollPageTo(page, 900);
    await barButton(page).click();
    await toTop(page).click();
    await expect(sections(page)).toBeHidden();
    await expect.poll(() => readTop(page)).toBe(0);
  });
});

test.describe('on a wide screen', () => {
  test('both menus stay visible, and a long list scrolls in its own area', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 500 });
    await open(page, LONG);
    await scrollToEnd(page);
    const link = pages(page).getByRole('link', { name: 'each()' });
    await expect(link).toBeInViewport();
    expect(await topOf(page, 'section-menu')).toBeLessThanOrEqual(76);
    const top = await page.evaluate(() => scrollY);
    const last = pages(page).getByRole('link', { name: 'readFromParent()' });
    await expect(last).not.toBeInViewport();
    await page.mouse.move(240, 300);
    await page.mouse.wheel(0, 2000);
    await expect(last).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(top);
    await expect(sections(page).getByRole('link', { name: 'Limits' })).toBeInViewport();
  });

  test('the page menu scrolls to show the full mark of each section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 500 });
    await open(page, '/more/how-it-works');
    const names = await sections(page).getByRole('link').allTextContents();
    const showEach = async (order: string[]) => {
      for (const name of order) {
        const heading = page.getByRole('main').getByRole('heading', { name, exact: true });
        await heading.evaluate((element) => element.scrollIntoView());
        await expect(currentSection(page)).toHaveText(name);
        await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
      }
      return sections(page).evaluate((area) => area.scrollTop);
    };
    const lowest = await showEach(names);
    expect(lowest).toBeGreaterThan(0);
    expect(await showEach(names.toReversed())).toBeLessThan(lowest);
  });

  test('the marks of both menus stay visible when the window becomes lower', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await open(page, LOW_MARKS);
    await scrollToDetails(page);
    await page.setViewportSize(LOW);
    await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    await expect(currentSection(page)).toHaveText('Details');
    await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
  });

  test('a menu that the reader scrolled keeps its position', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 180 });
    await open(page, LOW_MARKS);
    const top = await scrollToDetails(page);
    // The header is away, so the menus have the full height of the window.
    await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
    for (const area of menuAreas(page)) await area.evaluate((element) => element.scrollTo(0, 0));
    for (const mark of [currentPage(page), currentSection(page)]) {
      await expect(mark).not.toBeInViewport({ ratio: 1 });
    }
    await scrollPageTo(page, top + 10);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(top + 10);
    // The marks are out of the menus, so a lower or a higher window does not move them.
    for (const height of [180, 170, 175]) {
      await setHeight(page, height);
      for (const area of menuAreas(page)) {
        expect(await area.evaluate(({ scrollTop }) => scrollTop)).toBe(0);
      }
    }
  });

  test('the areas that scroll have a scrollbar in the colors of the site', async ({ page }) => {
    for (const [colorScheme, color] of [
      ['light', 'rgb(111, 98, 87)'],
      ['dark', 'rgb(160, 149, 138)'],
    ] as const) {
      await page.emulateMedia({ colorScheme });
      await open(page, LONG);
      const isSupported = await page.evaluate(() => CSS.supports('scrollbar-color', 'red blue'));
      test.skip(!isSupported, 'This browser shows its normal scrollbar');
      for (const area of ['html', 'section-menu', '#page-sections', 'article pre', 'dialog']) {
        const value = await page
          .locator(area)
          .first()
          .evaluate((element) => getComputedStyle(element).scrollbarColor);
        expect(value, area).toContain(color);
      }
    }
  });
});

test.describe('the bar of the sections', () => {
  for (const viewport of [PHONE, TABLET]) {
    test(`it is 44 px high at ${viewport.width} px, and its list lies over the text`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await open(page, LONG);
      await scrollPageTo(page, 1200);
      const top = coveredBy(viewport.width) - 44;
      await expect.poll(async () => (await bar(page).boundingBox())?.y).toBe(top);
      expect(await bar(page).boundingBox()).toMatchObject({ width: viewport.width, height: 44 });

      const place = await topOf(page, 'h1');
      await expect(sections(page)).toBeHidden();
      await barButton(page).focus();
      await page.keyboard.press('Enter');
      await expect(sections(page)).toBeVisible();
      expect(await topOf(page, 'h1')).toBe(place);
      expect(await topOf(page, '#page-sections')).toBe(top + 44);

      // Safari moves to links with the Tab key only with a setting of macOS.
      await sections(page).getByRole('link').first().focus();
      await expect(sections(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(sections(page)).toBeHidden();
      await expect(barButton(page)).toBeFocused();
    });
  }

  test('a long title of a section does not break its text into two lines', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, '/api/setup/delegate#listen-to-an-event-that-does-not-bubble');
    await expect(currentSection(page)).toHaveCount(1);
    const lines = await barButton(page).evaluate((button) => {
      const range = document.createRange();
      const text = [...button.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (text) range.selectNodeContents(text);
      return new Set([...range.getClientRects()].map(({ top }) => top)).size;
    });
    expect(lines).toBe(1);
  });

  test('a long list scrolls in its panel', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 300 });
    await open(page, LONG);
    await barButton(page).click();
    const last = sections(page).getByRole('link').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});

test.describe('the panels on a phone', () => {
  test.use({ viewport: PHONE });

  test('the menu opens below the header at each scroll position', async ({ page }) => {
    await open(page, LONG);
    await scrollToEnd(page);
    await menuButton(page).click();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeInViewport();
    // The list can be longer than the screen. The menu then scrolls to the page that is open.
    await expect(pages(page).getByRole('link', { name: 'each()' })).toBeInViewport({ ratio: 1 });
    expect(await topOf(page, '#main-menu')).toBe(60);
    expect(await topOf(page, '#section-menu')).toBe(104);

    await page.setViewportSize({ width: 390, height: 400 });
    const last = pages(page).getByRole('link', { name: 'readFromParent()' });
    const top = await page.evaluate(() => scrollY);
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(top);
  });

  test('only one is open, and a click outside closes it', async ({ page }) => {
    await open(page, LONG);
    await scrollPageTo(page, 600);
    await menuButton(page).click();
    await expect(pages(page)).toBeVisible();
    // The panel covers the bar, so only a keyboard reaches its button.
    await barButton(page).focus();
    await expect(pages(page)).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(sections(page)).toBeVisible();
    await menuButton(page).click();
    await expect(pages(page)).toBeVisible();
    await expect(sections(page)).toBeHidden();
    await menuButton(page).click();
    await expect(pages(page)).toBeHidden();

    await barButton(page).click();
    await expect(sections(page)).toBeVisible();
    await page.mouse.click(200, 800);
    await expect(sections(page)).toBeHidden();
  });

  test('the button of the bar closes its panel, also after a press in the panel', async ({
    page,
  }) => {
    await open(page, LONG);
    await barButton(page).click();
    await page.mouse.click(380, 107);
    await expect(sections(page)).toBeVisible();
    await barButton(page).click();
    await expect(sections(page)).toBeHidden();
  });

  test('a press on a heading of the panel does not close it', async ({ page }) => {
    await open(page, LONG);
    await menuButton(page).click();
    await pages(page).getByRole('heading', { name: 'Setup' }).click();
    await expect(pages(page)).toBeVisible();
  });

  test('a link to a section closes the panel', async ({ page }) => {
    await open(page, LONG);
    await barButton(page).click();
    await sections(page).getByRole('link', { name: 'Example' }).click();
    await expect(sections(page)).toBeHidden();
    await expect(page).toHaveURL(`${LONG}#example`);
  });
});

test.describe('on a low screen', () => {
  for (const width of [390, 1000]) {
    test(`the header and the bar go away at ${width} px, and come back`, async ({ page }) => {
      await page.setViewportSize({ width, height: 400 });
      await open(page, LONG);
      await page.mouse.move(width - 100, 300);
      await page.mouse.wheel(0, 700);
      await expect(header(page)).not.toBeInViewport();
      await expect(bar(page)).not.toBeInViewport();
      // The left menu gets the space of the header.
      if (width > 860) await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
      // WebKit scrolls slowly on Linux. Without this wait, the page only moves down, from 589 to 600.
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(700);
      await page.mouse.wheel(0, -100);
      await expect(header(page)).toBeInViewport({ ratio: 1 });
      await expect(bar(page)).toBeInViewport({ ratio: 1 });
    });
  }

  test('the marks of both menus are visible after the header comes back', async ({ page }) => {
    await page.setViewportSize(LOW);
    await open(page, LOW_MARKS);
    const top = await scrollToDetails(page);
    await expect(header(page)).not.toBeInViewport();
    await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
    // Each mark is at the lower edge of its menu, where the header takes the space.
    for (const mark of [currentPage(page), currentSection(page)]) {
      await mark.evaluate((element) => {
        const area = element.closest('section-menu, #page-sections');
        if (area) area.scrollTop += element.getBoundingClientRect().bottom - innerHeight + 1;
      });
      await expect(mark).toBeInViewport({ ratio: 1 });
    }
    await scrollPageTo(page, top - 10);
    await expect(header(page)).toBeInViewport({ ratio: 1 });
    await expect.poll(() => topOf(page, 'section-menu')).toBe(76);
    await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    await expect(currentSection(page)).toHaveText('Details');
    await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
  });

  for (const { name, button, area } of [
    { name: 'menu', button: menuButton, area: '#section-menu' },
    { name: 'list of the sections', button: barButton, area: '#page-sections' },
  ]) {
    test(`the ${name} shows its mark each time it opens on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: LOW.height });
      await open(page, LOW_MARKS);
      const top = (await scrollToDetails(page)) - 10;
      // A small scroll up brings the header and the bar back.
      await scrollPageTo(page, top);
      await expect(button(page)).toBeInViewport({ ratio: 1 });
      const list = page.locator(area);
      const mark = list.locator('a[aria-current]');
      for (let count = 0; count < 2; count++) {
        await button(page).click();
        await expect(mark).toBeInViewport({ ratio: 1 });
        // The reader scrolls the mark away, and closes the panel.
        await list.evaluate((element) => element.scrollTo(0, 0));
        await expect(mark).not.toBeInViewport({ ratio: 1 });
        await button(page).click();
        await expect(list).toBeHidden();
      }
      expect(await page.evaluate(() => scrollY)).toBe(top);
    });
  }

  test('a menu does not move when it opens and its mark is visible already', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await open(page, '/api/setup/define');
    await menuButton(page).click();
    await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    expect(await page.locator('section-menu').evaluate(({ scrollTop }) => scrollTop)).toBe(0);
  });

  test('the list of the sections opens at its start before the first section', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: LOW.height });
    await open(page, LOW_MARKS);
    const top = await scrollToDetails(page);
    await scrollPageTo(page, top - 10);
    await barButton(page).click();
    await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
    await barButton(page).click();
    await scrollPageTo(page, 0);
    await expect(currentSection(page)).toHaveCount(0);
    await barButton(page).click();
    await expect(sections(page)).toBeVisible();
    await expect.poll(() => sections(page).evaluate(({ scrollTop }) => scrollTop)).toBe(0);
  });

  for (const { name, hiddenAt, area } of [
    { name: 'left menu', hiddenAt: 860, area: '#section-menu' },
    { name: 'page menu', hiddenAt: 1080, area: '#page-sections' },
  ]) {
    test(`the ${name} shows its mark when a wider window makes it visible`, async ({ page }) => {
      await page.setViewportSize({ width: hiddenAt, height: 160 });
      await open(page, LOW_MARKS);
      const top = await scrollToDetails(page);
      // The text moves in a wider window, but this position stays in the same section.
      await scrollPageTo(page, top + 190);
      await expect(currentSection(page)).toHaveText('Details');
      const mark = page.locator(area).locator('a[aria-current]');
      const text = (await mark.textContent()) ?? '';
      await expect(page.locator(area)).toBeHidden();
      await page.setViewportSize({ width: hiddenAt + 20, height: 160 });
      await expect(page.locator(area)).toBeVisible();
      await expect(mark).toBeInViewport({ ratio: 1 });
      // A different mark also scrolls the menu, and then this test proves nothing.
      await expect(mark).toHaveText(text);
    });
  }

  for (const [narrow, wide] of [
    [
      { width: 430, height: 932 },
      { width: 932, height: 430 },
    ],
    [
      { width: 600, height: 500 },
      { width: 1000, height: 300 },
    ],
  ] as const) {
    test(`an open menu keeps its mark from ${narrow.width} to ${wide.width} px`, async ({
      page,
    }) => {
      await page.setViewportSize(narrow);
      await open(page, LOW_MARKS);
      await menuButton(page).click();
      await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
      await page.setViewportSize(wide);
      // The panel is now a column at the side.
      await expect(page.locator('section-menu')).toHaveCSS('position', 'sticky');
      await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    });
  }

  test('an open menu that the reader scrolled does not jump back to its mark', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 500 });
    await open(page, LOW_MARKS);
    await menuButton(page).click();
    const list = page.locator('section-menu');
    await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    await list.evaluate((element) => element.scrollTo(0, 0));
    await expect(currentPage(page)).not.toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1000, height: 300 });
    await expect(list).toHaveCSS('position', 'sticky');
    await waitForMenus(page);
    expect(await list.evaluate(({ scrollTop }) => scrollTop)).toBe(0);
  });

  test('an open menu keeps its mark when the phone turns back', async ({ page }) => {
    const narrow = { width: 600, height: 300 };
    await page.setViewportSize(narrow);
    await open(page, LOW_MARKS);
    await menuButton(page).click();
    await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    for (const [size, position] of [
      [{ width: 1000, height: 300 }, 'sticky'],
      [narrow, 'fixed'],
    ] as const) {
      await page.setViewportSize(size);
      await expect(page.locator('section-menu')).toHaveCSS('position', position);
      await waitForMenus(page);
      await expect(currentPage(page)).toBeInViewport({ ratio: 1 });
    }
  });

  test('a link that gets the focus stays visible, also if the mark was visible', async ({
    page,
  }) => {
    await page.setViewportSize(LOW);
    await open(page, '/more/how-it-works');
    await page.getByRole('heading', { name: 'Attributes' }).evaluate((heading) => {
      heading.scrollIntoView();
      scrollBy(0, 40);
    });
    await expect(currentSection(page)).toHaveText('Attributes');
    await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
    await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
    const link = sections(page).getByRole('link').first();
    await expect(link).not.toBeInViewport({ ratio: 1 });
    // The focus scrolls the menu, and also brings the header back.
    await link.focus();
    await expect.poll(() => topOf(page, 'section-menu')).toBe(76);
    await waitForMenus(page);
    await expect(link).toBeInViewport({ ratio: 1 });
  });

  for (const height of [170, 190]) {
    test(`a visible link that gets the focus stays visible at a height of ${height} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height });
      await open(page, LOW_MARKS);
      await scrollToDetails(page);
      await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
      const link = sections(page).getByRole('link', { name: 'Parameters' });
      await expect(link).toBeInViewport({ ratio: 1 });
      await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
      await link.focus();
      await expect.poll(() => topOf(page, 'section-menu')).toBe(76);
      await waitForMenus(page);
      await expect(link).toBeInViewport({ ratio: 1 });
      // The reader did not scroll the mark away, so it counts again after the focus leaves the menu.
      await link.blur();
      await setHeight(page, height - 10);
      await expect(currentSection(page)).toHaveText('Details');
      await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
    });
  }

  test('a link that the reader opened in a new tab does not replace the mark', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 400 });
    await open(page, LOW_MARKS);
    await scrollToDetails(page);
    // This click leaves the focus on the link. A click that opens the section takes it away.
    await sections(page)
      .getByRole('link', { name: 'Parameters' })
      .click({ modifiers: ['ControlOrMeta'] });
    await setHeight(page, 150);
    await expect(currentSection(page)).toHaveText('Details');
    await expect(currentSection(page)).toBeInViewport({ ratio: 1 });
  });

  test('a link of the page menu that gets the focus stays visible', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 400 });
    await open(page, '/more/how-it-works');
    // At the end of the page, the footer moves the menu up.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight - 3 * innerHeight));
    await expect.poll(() => topOf(page, 'section-menu')).toBe(0);
    await sections(page).evaluate((element) => element.scrollTo(0, 0));
    await expect(currentSection(page)).not.toBeInViewport();
    const link = sections(page).getByRole('link').first();
    await link.focus();
    // The focus brings the header back, and the menu becomes lower.
    await expect.poll(() => topOf(page, 'section-menu')).toBe(76);
    await setHeight(page, 400);
    await expect(link).toBeInViewport({ ratio: 1 });
  });

  test('the header does not move for a reader who prefers less motion', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    for (const [reducedMotion, duration] of [
      ['no-preference', '0.2s'],
      ['reduce', '0s'],
    ] as const) {
      await page.emulateMedia({ reducedMotion });
      await open(page, LONG);
      await expect(header(page)).toHaveCSS('transition-duration', duration);
      await expect(bar(page)).toHaveCSS('transition-duration', duration);
    }
  });

  test('the header stays while a panel is open or while it has the focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await open(page, LONG);
    await scrollPageTo(page, 300);
    await scrollPageTo(page, 250);
    await barButton(page).click();
    await scrollPageTo(page, 900);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
    await expect(header(page)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await scrollPageTo(page, 1200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(1200);
    await expect(header(page)).toBeInViewport({ ratio: 1 });

    await page.mouse.click(200, 390);
    await scrollPageTo(page, 1500);
    await expect(header(page)).not.toBeInViewport();
    await menuButton(page).focus();
    await expect(header(page)).toBeInViewport({ ratio: 1 });
  });
});

test('nothing is sticky on paper', async ({ page }) => {
  for (const viewport of [PHONE, TABLET, DESKTOP]) {
    await page.setViewportSize(viewport);
    await open(page, LONG);
    await page.emulateMedia({ media: 'print' });
    await expect(barButton(page)).toBeHidden();
    const sticky = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((element) => ['sticky', 'fixed'].includes(getComputedStyle(element).position))
        .filter((element) => element.checkVisibility())
        .map(({ localName }) => localName),
    );
    expect(sticky).toEqual([]);
    await page.emulateMedia({ media: 'screen' });
  }
});

test('a page without a list of sections has no bar', async ({ page }) => {
  await page.setViewportSize(PHONE);
  for (const path of ['/', '/404']) {
    await open(page, path);
    await expect(bar(page)).toHaveCount(0);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const width of [320, 390, 1000]) {
    test(`the lists are above the text at ${width} px, and the bar has links to them`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(LONG);
      const title = await topOf(page, 'h1');
      await expect(pages(page)).toBeVisible();
      await expect(sections(page)).toBeVisible();
      const box = await sections(page).boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(title);
      await expect(page.getByRole('button', { name: 'On this page' })).toBeHidden();

      await page.locator('h2#limits').scrollIntoViewIfNeeded();
      expect((await header(page).boundingBox())?.y).toBe(0);
      expect((await header(page).boundingBox())?.height).toBe(width > 860 ? 76 : 60);
      const guide = page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Guide' });
      await expect(guide).toBeInViewport({ ratio: 1 });
      await expect(sections(page)).not.toBeInViewport();
      await page.getByRole('link', { name: 'On this page' }).click();
      await expect(sections(page).getByRole('link', { name: 'Parameters' })).toBeInViewport();
      if (width > 860) return;
      await page.getByRole('link', { name: 'Pages', exact: true }).click();
      await expect(pages(page).getByRole('link', { name: 'define()' })).toBeInViewport();
    });
  }

  test('the link to the top is always visible, and works', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto(LONG);
    const link = page.getByRole('link', { name: 'Back to top' });
    await expect(link).toBeVisible();
    await scrollToEnd(page);
    await link.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });

  test('both lists are sticky on a wide screen, and the header has its line', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto(LONG);
    await page.locator('h2#limits').scrollIntoViewIfNeeded();
    await expect(pages(page).getByRole('link', { name: 'define()' })).toBeInViewport();
    await expect(sections(page)).toBeInViewport();
    await expect(header(page)).not.toHaveCSS('box-shadow', 'none');
  });

  test('nothing is sticky on a low screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await page.goto(LONG);
    await page.locator('h2#limits').scrollIntoViewIfNeeded();
    await expect(header(page)).not.toBeInViewport();
    await expect(page.locator('page-menu p')).not.toBeInViewport();
  });
});
