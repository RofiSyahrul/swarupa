/** The first row and the first column of a table stay visible. */
import type { Page } from '@playwright/test';
import { DESKTOP, expect, open, PHONE, test } from './site.ts';

/** The table with the features. Its header row has a copy. */
const readTable = (page: Page) =>
  page.locator('sticky-table').evaluate((host) => {
    const boxOf = (selector: string) => {
      const { left, top, width, bottom } = host
        .querySelector(selector)
        ?.getBoundingClientRect() ?? {
        left: Number.NaN,
        top: Number.NaN,
        width: Number.NaN,
        bottom: Number.NaN,
      };
      return { left, top, width, bottom };
    };
    return {
      area: boxOf('.area'),
      head: boxOf('.head'),
      copy: boxOf('.head th:nth-child(5)'),
      column: boxOf('.area thead th:nth-child(5)'),
      firstCopy: boxOf('.head th:first-child'),
      firstCell: boxOf('.area tbody tr:last-child td:first-child'),
      lastRow: boxOf('.area tbody tr:last-child'),
    };
  });

for (const viewport of [PHONE, DESKTOP]) {
  test.describe(`a wide table at ${viewport.width} px`, () => {
    test.beforeEach(async ({ page }) => {
      // On a desktop, the table must be higher than the screen.
      await page.setViewportSize({ ...viewport, height: 480 });
      await open(page, '/more/comparison');
      await page
        .locator('sticky-table tbody tr')
        .nth(3)
        .evaluate((row) => {
          row.scrollIntoView({ block: 'center' });
        });
    });

    test('the header row stays below the menus, and moves with its columns', async ({ page }) => {
      const covered = await page.evaluate(() => {
        const bars = ['site-header', 'page-menu'].map((name) => document.querySelector(name));
        const [header, menu] = bars.map((bar) => bar?.getBoundingClientRect());
        const isBar =
          getComputedStyle(bars[1] as Element).position === 'sticky' && innerWidth <= 1080;
        return Math.max(header?.bottom ?? 0, isBar ? (menu?.bottom ?? 0) : 0);
      });
      await expect
        .poll(async () => Math.abs((await readTable(page)).head.top - covered))
        .toBeLessThan(2);

      await page.locator('.area').evaluate((area) => {
        area.scrollLeft = 150;
      });
      await expect
        .poll(async () => {
          const { copy, column } = await readTable(page);
          return Math.max(Math.abs(copy.left - column.left), Math.abs(copy.width - column.width));
        })
        .toBeLessThan(1);
      const { area, firstCopy, firstCell } = await readTable(page);
      expect(Math.abs(firstCopy.left - area.left)).toBeLessThan(1);
      expect(Math.abs(firstCell.left - area.left)).toBeLessThan(1);
    });

    test('the header row leaves together with the last row', async ({ page }) => {
      await page.getByRole('heading', { name: 'Speed and size' }).evaluate((heading) => {
        scrollTo(0, scrollY + heading.getBoundingClientRect().top - 60);
      });
      await expect
        .poll(async () => {
          const { head, lastRow } = await readTable(page);
          return head.bottom - lastRow.bottom;
        })
        .toBeLessThan(1);
    });
  });
}

test('the copy of the header row is only for the eyes', async ({ page }) => {
  await open(page, '/more/comparison');
  await expect(page.getByRole('columnheader', { name: 'Alpine' })).toHaveCount(1);
  await expect(page.locator('.head')).toHaveAttribute('aria-hidden', 'true');
});

test('at the start, the copy covers the header row exactly', async ({ page }) => {
  await open(page, '/more/comparison');
  await expect
    .poll(async () => {
      const { head, area } = await readTable(page);
      return Math.abs(head.top - area.top);
    })
    .toBeLessThan(1);
});

test('a link in the table is not behind the first row or column when it gets the focus', async ({
  page,
}) => {
  await page.setViewportSize({ ...PHONE, height: 480 });
  await open(page, '/more/comparison');
  await expect(page.locator('sticky-table.keeps-column')).toBeVisible();
  for (const link of (await page.locator('.area tbody a').all()).reverse()) {
    await link.focus();
    const isVisible = await link.evaluate((element) => {
      const box = element.getClientRects()[0];
      return (
        box && element.contains(document.elementFromPoint(box.left + 2, box.top + box.height / 2))
      );
    });
    expect(isVisible, (await link.getAttribute('href')) ?? '').toBe(true);
  }
});

test('a keyboard can reach the area that scrolls', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '/more/comparison');
  const area = page.locator('.area');
  await area.focus();
  // A browser scrolls the element that has the focus. WebKit does not do this in a test.
  await expect(area).toBeFocused();
});

test('a first column that is too wide for a phone does not stay', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '/guide/elements');
  const first = page.locator('.area th:first-child').first();
  await expect(page.locator('sticky-table .head th').first()).toBeAttached();
  await expect(first).toHaveCSS('position', 'static');
  await page.setViewportSize(DESKTOP);
  await expect(first).toHaveCSS('position', 'sticky');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('there is no copy, and the table still scrolls', async ({ page }) => {
    await page.goto('/more/comparison');
    await expect(page.locator('.head')).toBeHidden();
    const area = page.locator('.area');
    expect(await area.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  });
});
