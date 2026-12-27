import { DESKTOP, expect, OWN_PAGES, PAGES, PHONE, test } from './site.ts';

test.use({ javaScriptEnabled: false });

for (const viewport of [PHONE, DESKTOP]) {
  test.describe(`without JavaScript at ${viewport.width} px`, () => {
    test.use({ viewport });

    for (const path of PAGES) {
      test(`${path} shows its text and its menu, and no control that cannot work`, async ({
        page,
      }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (OWN_PAGES.includes(path)) return;
        const menu = page.getByRole('navigation', { name: 'Main' });
        await expect(menu.getByRole('link', { name: 'Guide' })).toBeVisible();
        for (const name of ['Search', 'Toggle theme', 'Menu']) {
          await expect(page.getByRole('banner').getByRole('button', { name })).toBeHidden();
        }
      });
    }

    test('the menus are visible, and mark the open page', async ({ page }) => {
      await page.goto('/start/getting-started');
      const link = page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Guide' });
      await expect(link).toHaveAttribute('aria-current', 'true');
      const menu = page.getByRole('navigation', { name: 'Section' });
      const open = menu.getByRole('link', { name: 'Getting started' });
      await expect(open).toBeVisible();
      await expect(open).toHaveAttribute('aria-current', 'page');
    });

    test('the form of the example filters the cities on the server', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('switch')).toBeHidden();
      await expect(page.getByText('JavaScript is off.')).toBeVisible();
      await expect(page.getByRole('listitem').filter({ hasText: 'Osaka' })).toBeVisible();
      await page.getByLabel('City').fill('band');
      await page.getByRole('main').getByRole('button', { name: 'Search' }).click();
      await expect(page).toHaveURL('/cities?city=band');
      await expect(page.getByLabel('City')).toHaveValue('band');
      await expect(page.getByRole('listitem').filter({ hasText: 'Bandung' })).toBeVisible();
      await expect(page.getByRole('listitem').filter({ hasText: 'Osaka' })).toBeHidden();
      await expect(page.getByText('The server found 1 of 100 cities')).toBeVisible();
    });
  });
}
