import {
  CHROMIUM_ONLY,
  DESKTOP,
  expect,
  OWN_PAGES,
  PAGE_TYPES,
  PAGES,
  PHONE,
  pathnameOf,
  resize,
  test,
} from './site.ts';

test.use({ javaScriptEnabled: false });

for (const path of PAGES) {
  // The menu and the buttons come from the shared shell, so the other browsers open one page of each type.
  const details = PAGE_TYPES.includes(pathnameOf(path)) ? {} : CHROMIUM_ONLY;
  test(
    `${path} shows its text and its menu, and no control that cannot work`,
    details,
    async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(path);
      for (const viewport of [PHONE, DESKTOP]) {
        await resize(page, viewport);
        const at = `${path} at ${viewport.width} px`;
        await expect.soft(page.getByRole('heading', { level: 1 }), at).toBeVisible();
        if (OWN_PAGES.includes(path)) continue;
        const menu = page.getByRole('navigation', { name: 'Main' });
        await expect.soft(menu.getByRole('link', { name: 'Guide' }), at).toBeVisible();
        for (const name of ['Search', 'Toggle theme', 'Menu']) {
          const button = page.getByRole('banner').getByRole('button', { name });
          await expect.soft(button, at).toBeHidden();
        }
      }
    },
  );
}

for (const viewport of [PHONE, DESKTOP]) {
  test.describe(`without JavaScript at ${viewport.width} px`, () => {
    test.use({ viewport });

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
