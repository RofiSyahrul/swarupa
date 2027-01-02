/** Runs the code of the guide, as the page shows it. */
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { expect, HTMX, pageOf, TURBO, test } from './server.ts';

const GUIDE = join(import.meta.dirname, '..', '..', 'docs', 'site', 'guide', 'htmx-and-turbo.md');
const BLOCK = /^```(\w+)\n(.*?)^```/gms;

/** The code block of this language that contains `text`. */
async function codeWith(language: 'html' | 'ts', text: string) {
  const blocks = [...(await readFile(GUIDE, 'utf8')).matchAll(BLOCK)];
  const code = blocks.find(([, name, code]) => name === language && code?.includes(text))?.[2];
  if (!code) throw new Error(`The guide has no ${language} code with ${text}`);
  return language === 'ts'
    ? stripTypeScriptTypes(code).replace("'swarupa'", "'/swarupa.min.js'")
    : code;
}

const SCRIPT = '<script type="module" src="/component.js"></script>';

for (const [version, file] of Object.entries(HTMX)) {
  test(`${version}: the order of the guide keeps its amount`, async ({ page, visit }) => {
    await visit(file, {
      '/': pageOf(await codeWith('html', '<my-order>'), SCRIPT),
      '/component.js': await codeWith('ts', "define('my-order'"),
      '/menu': '<button class="add">Add the cake</button> <my-amount>0</my-amount>',
    });
    const amount = page.locator('my-amount');
    await page.getByRole('button', { name: 'Add the soup' }).click();
    await expect(amount).toHaveText('1');
    await page.getByRole('button', { name: 'Show the next menu' }).click();
    await page.getByRole('button', { name: 'Add the cake' }).click();
    await expect(amount).toHaveText('2');
  });
}

test('the hint of the guide is there one time after the Back button of Turbo', async ({
  page,
  visit,
}) => {
  await visit(TURBO, {
    '/': pageOf('<a href="/two">Next</a><my-hint></my-hint>', SCRIPT),
    '/component.js': await codeWith('ts', "define('my-hint'"),
    '/two': pageOf('<h1>Second page</h1>'),
  });
  const hint = page.getByText('Press Escape to close.');
  await expect(hint).toHaveCount(1);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
  await page.goBack();
  await expect(hint).toHaveCount(1);
});
