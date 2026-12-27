import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { DESKTOP, expect, fileOf, open, PHONE, test, waitForExample } from './site.ts';

const PATH = '/api/setup/define';
const FILES = ['save-button.ts', 'index.html', 'save-button.css'];

const OWN_FILES = [fileOf('save-button', 'js'), fileOf('save-button', 'css')];

const readFile = (name: string) =>
  readFileSync(join(import.meta.dirname, '../../../examples/save-button', name), 'utf8').trim();

const exampleOf = (page: Page) => page.getByRole('region', { name: 'Save button' });

/** Checks that only the panel of this file is visible, with the text of the file on the disk. */
async function expectFile(page: Page, name: string) {
  const example = exampleOf(page);
  await expect(example.getByRole('tab', { selected: true })).toHaveText(name);
  await expect(example.getByRole('tabpanel')).toHaveCount(1);
  const panel = example.getByRole('tabpanel', { name });
  expect((await panel.locator('pre').innerText()).trim()).toBe(readFile(name));
}

for (const viewport of [PHONE, DESKTOP]) {
  test(`each tab shows its file at ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await open(page, PATH);
    await expect(exampleOf(page).getByRole('tab')).toHaveText(FILES);
    await expectFile(page, 'save-button.ts');
    for (const name of FILES) {
      await exampleOf(page).getByRole('tab', { name }).click();
      await expectFile(page, name);
    }
  });
}

test('the keyboard moves between the tabs', async ({ page }) => {
  await open(page, PATH);
  const tab = (name: string) => exampleOf(page).getByRole('tab', { name });
  await tab('save-button.ts').focus();
  for (const [key, name] of [
    ['ArrowRight', 'index.html'],
    ['End', 'save-button.css'],
    ['ArrowRight', 'save-button.ts'],
    ['ArrowLeft', 'save-button.css'],
    ['Home', 'save-button.ts'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(tab(name)).toBeFocused();
    await expectFile(page, name);
  }
  await expect(exampleOf(page).locator('[role=tab][tabindex="0"]')).toHaveCount(1);
});

test('a button of an example looks like a button of the site', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, PATH);
  const button = exampleOf(page).getByRole('button', { name: 'Save' });
  await expect(button).toHaveCSS('color', 'rgb(105, 75, 53)');
  await expect(button).toHaveCSS('font-weight', '600');
});

test('the example links to its folder', async ({ page }) => {
  await open(page, PATH);
  await expect(exampleOf(page).getByRole('link', { name: 'Open the folder' })).toHaveAttribute(
    'href',
    'https://github.com/RofiSyahrul/swarupa/tree/main/examples/save-button',
  );
});

test('the example works after a navigation in the site', async ({ page }) => {
  await open(page, PATH);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Guide' }).click();
  await expect(page).toHaveURL('/guide');
  await page.getByRole('main').getByRole('link', { name: 'Getting started' }).click();
  await expect(page).toHaveURL('/start/getting-started');
  const button = exampleOf(page).getByRole('button', { name: 'Save' });
  await waitForExample(page, 'save-button');
  await button.click();
  await expect(page.locator('save-button')).toHaveClass('saved');
  await exampleOf(page).getByRole('tab', { name: 'index.html' }).click();
  await expectFile(page, 'index.html');
});

test('a page without an example does not load its script or its CSS', async ({ page }) => {
  const files: string[] = [];
  page.on('request', (request) => files.push(new URL(request.url()).pathname));
  const ownFiles = () => OWN_FILES.filter((file) => files.includes(file)).length;
  await open(page, '/');
  expect(ownFiles()).toBe(0);
  await open(page, PATH);
  await expect.poll(ownFiles).toBe(2);
});

test('the example preloads no file, because the page has the library already', async ({ page }) => {
  await open(page, PATH);
  await waitForExample(page, 'save-button');
  await expect(page.locator('link[rel="modulepreload"]')).toHaveCount(0);
});

test('the example says when its script does not load', async ({ page, errors }) => {
  await page.route(`**${OWN_FILES[0]}`, (route) => route.abort());
  await open(page, PATH);
  await expect(exampleOf(page).getByRole('alert')).toContainText('did not start');
  // The browser reports the request that the test stopped, and nothing else.
  expect(
    errors.filter((error) => !/failed to load/i.test(error) && !error.includes(OWN_FILES[0] ?? '')),
  ).toEqual([]);
  errors.length = 0;
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all files are visible with their names, and there are no tabs', async ({ page }) => {
    await page.goto(PATH);
    const example = exampleOf(page);
    await expect(example.getByRole('button', { name: 'Save' })).toBeVisible();
    await expect(example.getByText('JavaScript is off')).toBeVisible();
    await expect(example.getByRole('tab')).toHaveCount(0);
    for (const name of FILES) {
      const panel = example.getByRole('tabpanel', { name });
      await expect(panel).toBeVisible();
      await expect(panel.locator('pre')).toHaveText(readFile(name));
      await expect(panel.getByText(name, { exact: true })).toBeVisible();
    }
    await expect(page.locator(`link[href="${OWN_FILES[1]}"]`)).toHaveCount(1);
  });
});
