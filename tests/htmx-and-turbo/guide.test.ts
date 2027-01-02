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

const HINT = {
  '/two': pageOf('<h1>Second page</h1>'),
  '/component.js': await codeWith('ts', "define('my-hint'"),
};
for (const [name, file, link] of [
  ['Turbo', TURBO, '<a href="/two">Next</a>'],
  ['htmx 2', HTMX['htmx 2'], '<a href="/two" hx-boost="true">Next</a>'],
] as const) {
  test(`${name}: the hint of the guide is there one time after the Back button`, async ({
    page,
    visit,
  }) => {
    await visit(file, {
      ...HINT,
      '/': pageOf(`${link}<my-hint></my-hint><my-note></my-note>`, SCRIPT),
    });
    // Without the check of the guide, the element is there two times.
    await page.evaluate(() => swarupa.define('my-note', ({ host }) => host.append('Note.')));
    const note = page.locator('my-note');
    await expect(note).toHaveText('Note.');
    const hint = page.getByText('Press Escape to close.');
    await expect(hint).toHaveCount(1);
    await page.getByRole('link', { name: 'Next' }).click();
    await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('link', { name: 'Next' })).toBeVisible();
    await expect(note).toHaveText('Note.Note.');
    await expect(hint).toHaveCount(1);
  });
}

test('the guide has the versions that the tests use', async () => {
  const guide = await readFile(GUIDE, 'utf8');
  for (const [name, title] of [
    ['htmx.org', 'htmx 2'],
    ['htmx-4', 'htmx 4'],
    ['@hotwired/turbo', 'Turbo 8'],
  ] as const) {
    const file = join(import.meta.dirname, 'node_modules', name, 'package.json');
    const { version } = JSON.parse(await readFile(file, 'utf8'));
    expect(guide).toContain(`${title}${version.slice(1)}`);
  }
});
