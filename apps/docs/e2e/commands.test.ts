import type { Page } from '@playwright/test';
import { DESKTOP, expect, open, PHONE, test } from './site.ts';

const guide = '/start/getting-started';
const blocks = (page: Page) => page.locator('command-tabs');
const expectAll = async (page: Page, text: RegExp) => {
  for (const block of await blocks(page).all()) {
    await expect(block.getByRole('tabpanel')).toHaveCount(1);
    await expect(block.getByRole('tabpanel')).toHaveText(text);
  }
};

for (const viewport of [PHONE, { width: 1000, height: 800 }, DESKTOP]) {
  test(`a tab applies to all commands at ${viewport.width} px, and the browser remembers it`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await open(page, guide);
    expect(await blocks(page).count()).toBeGreaterThan(3);
    await expectAll(page, /np[mx] /);
    await blocks(page).first().getByRole('tab', { name: 'yarn' }).click();
    await expectAll(page, /yarn /);
    await expect(blocks(page).first().getByRole('tabpanel')).toContainText('yarn add --dev vite');

    await page.reload();
    await expectAll(page, /yarn /);
    await page.getByRole('link', { name: 'Swarupa, start page' }).click();
    await expect(page).toHaveURL('/');
    await expectAll(page, /yarn add swarupa/);
  });
}

test('a command in a list has only the box of its tabs', async ({ page }) => {
  await open(page, guide);
  const inList = page.getByRole('listitem').locator('command-tabs');
  expect(await inList.count()).toBeGreaterThan(2);
  for (const block of await inList.all()) {
    const code = block.getByRole('tabpanel').locator('pre');
    await expect(code).toHaveCSS('border-top-width', '0px');
    await expect(code).toHaveCSS('margin-top', '0px');
  }
});

test('the keyboard moves between the package managers', async ({ page }) => {
  await open(page, guide);
  const first = blocks(page).first();
  await first.getByRole('tab', { name: 'npm', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(first.getByRole('tab', { name: 'pnpm' })).toBeFocused();
  await expectAll(page, /pnpm (?:add|exec) /);
  await expect(page.locator('command-tabs [role=tab][tabindex="0"]')).toHaveCount(
    await blocks(page).count(),
  );
  await page.keyboard.press('ArrowLeft');
  await expectAll(page, /np[mx] /);
});

test('a tab applies to the other open pages', async ({ page, context }) => {
  await open(page, guide);
  const other = await context.newPage();
  await open(other, '/');
  await blocks(page).first().getByRole('tab', { name: 'pnpm' }).click();
  await expectAll(other, /pnpm add swarupa/);
});

test('a command works without the storage of the browser', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The storage is blocked', 'SecurityError');
      },
    });
  });
  await open(page, guide);
  await blocks(page).first().getByRole('tab', { name: 'pnpm' }).click();
  await expectAll(page, /pnpm /);
});

test('each page with a command of npm shows its tabs', async ({ page }) => {
  for (const path of ['/', guide, '/guide/lint-rules', '/guide/tests']) {
    await open(page, path);
    expect(await blocks(page).count(), path).toBeGreaterThan(0);
    const other = page.locator('pre:not(command-tabs pre)', { hasText: /^\s*(?:npm|npx) / });
    await expect(other, path).toHaveCount(0);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all commands are visible with their names', async ({ page }) => {
    await page.goto('/');
    const block = blocks(page);
    await expect(block.getByRole('tab')).toHaveCount(0);
    for (const [name, command] of [
      ['npm', 'npm install swarupa'],
      ['pnpm', 'pnpm add swarupa'],
      ['yarn', 'yarn add swarupa'],
    ] as const) {
      const panel = block.getByRole('tabpanel', { name, exact: true });
      await expect(panel.locator('p')).toBeVisible();
      await expect(panel.locator('pre')).toHaveText(command);
      await expect(panel.locator('pre')).toBeVisible();
    }
  });
});
