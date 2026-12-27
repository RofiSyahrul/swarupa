import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DESKTOP, expect, open, test } from './site.ts';

const docs = join(import.meta.dirname, '../../../docs/site');
const ORDER = /^order: (\d+)$/m;
const TITLE = /^# (.+)$/m;

const INDEX_PAGES = [
  {
    name: 'Guide',
    path: '/guide',
    groups: { Start: 'start', Guide: 'guide', More: 'more' },
  },
  {
    name: 'API',
    path: '/api',
    groups: {
      Setup: 'api/setup',
      Signals: 'api/signals',
      Page: 'api/page',
      'Shared values': 'api/shared-values',
    },
  },
];

/** The titles and the addresses of the Markdown files in a folder, in their sequence. */
const readFolder = (folder: string) =>
  readdirSync(join(docs, folder))
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const text = readFileSync(join(docs, folder, file), 'utf8');
      return {
        order: Number(ORDER.exec(text)?.[1]),
        title: TITLE.exec(text)?.[1]?.replaceAll('`', ''),
        path: `/${folder}/${file.slice(0, -'.md'.length)}`,
      };
    })
    .sort((a, b) => a.order - b.order)
    .map(({ title, path }) => ({ title, path }));

for (const { name, path, groups } of INDEX_PAGES) {
  test(`${path} lists all pages of its groups, with their descriptions`, async ({
    page,
    request,
  }) => {
    await open(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(Object.keys(groups));
    for (const [group, folder] of Object.entries(groups)) {
      const items = main.getByRole('region', { name: group, exact: true }).getByRole('listitem');
      const links = await items
        .getByRole('link')
        .evaluateAll((all) =>
          all.map((link) => ({ title: link.textContent, path: link.getAttribute('href') })),
        );
      expect(links).toEqual(readFolder(folder));
      for (const item of await items.all()) {
        const address = (await item.getByRole('link').getAttribute('href')) ?? '';
        const html = await (await request.get(address)).text();
        const description = await page.evaluate(
          (text) =>
            new DOMParser()
              .parseFromString(text, 'text/html')
              .querySelector<HTMLMetaElement>('meta[name=description]')?.content,
          html,
        );
        expect(description).toBeTruthy();
        await expect(item).toContainText(description ?? '');
      }
    }
  });

  test(`"${name}" in the header opens ${path}, and marks each page of the section`, async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, '/');
    const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });
    await expect(link).not.toHaveAttribute('aria-current');
    await link.click();
    await expect(page).toHaveURL(path);
    await expect(link).toHaveAttribute('aria-current', 'page');
    for (const folder of Object.values(groups)) {
      const title = readFolder(folder)[0]?.title ?? '';
      await page.getByRole('main').getByRole('link', { name: title, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(link).toHaveAttribute('aria-current', 'true');
      await link.click();
      await expect(page).toHaveURL(path);
    }
  });

  test(`the search finds ${path}, but not for the pages in its list`, async ({ page }) => {
    await open(page, '/');
    await page.keyboard.press('ControlOrMeta+k');
    const search = page.getByRole('dialog', { name: 'Search' });
    const results = search.getByRole('link');
    const result = search.locator(`a[href="${path}"]`);
    for (const text of [name, `${name} ${Object.keys(groups)[0]}`]) {
      await search.getByRole('searchbox').fill(text);
      await expect(result).toBeVisible();
    }
    const [first] = readFolder(Object.values(groups)[0] ?? '');
    await search.getByRole('searchbox').fill(first?.title ?? '');
    await expect(results.first()).toHaveAttribute('href', first?.path ?? '');
    await expect(result).toHaveCount(0);
  });
}

for (const [address, target] of [
  ['/start', '/guide#start'],
  ['/more', '/guide#more'],
  ['/api/setup', '/api#setup'],
  ['/api/signals', '/api#signals'],
  ['/api/page', '/api#page'],
  ['/api/shared-values', '/api#shared-values'],
] as const) {
  test(`${address} opens its group on the index page`, async ({ page }) => {
    // Only a low screen must scroll to the first group.
    await page.setViewportSize({ width: 390, height: 500 });
    for (const path of [address, `${address}/`]) {
      await page.goto(path);
      await expect(page).toHaveURL(target);
      const heading = page.locator(target.slice(target.indexOf('#')));
      await expect(heading).toBeInViewport({ ratio: 1 });
      const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
      expect(top).toBeGreaterThanOrEqual(60);
    }
  });
}
