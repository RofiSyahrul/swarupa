import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator } from '@playwright/test';
import { DESKTOP, expect, extraWidthOf, open, PHONE, test } from './site.ts';

const DEMOS = [
  {
    title: 'Table with filter and sort',
    path: '/demos/table',
    file: 'planet-table/planet-table.client.ts',
  },
  { title: 'Task list', path: '/demos/tasks', file: 'task-board/task-board.client.ts' },
  { title: 'Form with validation', path: '/demos/form', file: 'booking-form/booking-form.ts' },
];

test('"Demos" in the menu opens the list of the demos, and marks the section', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await open(page, '/');
  const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Demos' });
  await link.click();
  await expect(page).toHaveURL('/demos');
  await expect(link).toHaveAttribute('aria-current', 'page');
  const list = page.getByRole('main').getByRole('listitem');
  await expect(list.getByRole('link')).toHaveText(DEMOS.map(({ title }) => title));
  await list.getByRole('link').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(DEMOS[0]?.title ?? '');
  await expect(link).toHaveAttribute('aria-current', 'true');
});

test('the search finds a demo by its title, its description and its functions', async ({
  page,
}) => {
  await open(page, '/');
  await page.keyboard.press('ControlOrMeta+k');
  const search = page.getByRole('dialog', { name: 'Search' });
  const field = search.getByRole('searchbox');
  for (const [text, title] of [
    ['form with validation', 'Form with validation'],
    ['without a database', 'Task list'],
    ['planets getJson', 'Table with filter and sort'],
  ] as const) {
    await field.fill(text);
    await expect(search.getByRole('link', { name: title })).toBeVisible();
  }
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(`${javaScriptEnabled ? 'with' : 'without'} JavaScript`, () => {
    test.use({ javaScriptEnabled });

    for (const { title, path, file } of DEMOS) {
      test(`${path} shows its code after a click, and links to its folder`, async ({ page }) => {
        await page.setViewportSize(DESKTOP);
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
        const demo = page.getByRole('region', { name: 'Demo' });
        const code = demo.getByRole('region', { name: 'Code' });
        await expect(code).toBeHidden();
        await demo.locator('summary').focus();
        await page.keyboard.press('Enter');
        await expect(code).toBeVisible();
        const text = await code.locator('pre').innerText();
        const source = join(import.meta.dirname, '../../../examples', file);
        expect(text.trim()).toBe(readFileSync(source, 'utf8').trim());
        await expect(demo.getByRole('link', { name: 'Open the folder' })).toHaveAttribute(
          'href',
          `https://github.com/RofiSyahrul/swarupa/tree/main/examples/${file.split('/')[0]}`,
        );

        const link = await demo.getByRole('link', { name: 'Open the folder' }).boundingBox();
        const button = await demo.locator('summary').boundingBox();
        expect(Math.abs((link?.y ?? 0) - (button?.y ?? 99))).toBeLessThan(12);

        // On a wide screen, the code is to the right of the demo. On a phone, it is below it.
        const boxOf = async (part: Locator) => {
          const box = await part.boundingBox();
          if (!box) throw new Error('a part of the demo is not visible');
          return box;
        };
        const result = demo.locator('.example-result');
        const [left, right] = [await boxOf(result), await boxOf(code)];
        expect(Math.abs(left.x + left.width - right.x)).toBeLessThan(2);
        expect(Math.abs(left.y - right.y)).toBeLessThan(2);
        await page.setViewportSize(PHONE);
        const [above, below] = [await boxOf(result), await boxOf(code)];
        expect(below.y).toBeGreaterThan(above.y + above.height - 1);
      });
    }
  });
}

test.describe('without JavaScript on a small phone', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

  test('the header has the links to the site in one row', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('navigation', { name: 'Main' });
    await expect(menu.getByRole('link')).toHaveText(['Guide', 'API', 'Demos']);
    expect(await extraWidthOf(page)).toBe(0);
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'Source code' }),
    ).toBeVisible();
  });
});

test.describe('without JavaScript on a phone', () => {
  test.use({ javaScriptEnabled: false });

  for (const width of [360, 361, 375, 389, 390, 414]) {
    test(`all links of the header fit in one row at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/demos');
      const logo = await page.getByRole('link', { name: 'Swarupa, start page' }).boundingBox();
      const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
      await expect(links).toHaveCount(4);
      let end = (logo?.x ?? 0) + (logo?.width ?? 0);
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        if (!box) throw new Error('a link is not visible');
        expect(box.x).toBeGreaterThan(end + 3);
        expect(box.height).toBeLessThan(50);
        end = box.x + box.width;
      }
      // The page has a margin of 16 pixels.
      expect(end).toBeLessThanOrEqual(width - 15);
    });
  }
});
