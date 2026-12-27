/** The files for search engines and LLMs. The expected texts come from the files in the repo. */
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRequestContext, Page } from '@playwright/test';
import { expect, open, PAGES, test } from './site.ts';

const root = join(import.meta.dirname, '../../..');
const folder = join(root, 'docs/site');
/** The address of each page of the documentation. */
const DOCS = globSync('**/*.md', { cwd: folder })
  .map((file) => `/${file.replaceAll('\\', '/').replace(/\.md$/, '')}`)
  .sort();
/** The start of each address in the files. The canonical address of a page has it too. */
const originOf = async (page: Page) => {
  await page.goto('/');
  const address = await page.locator('link[rel=canonical]').getAttribute('href');
  return new URL(address ?? '').origin;
};
const read = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path, { maxRedirects: 0 });
  expect(response.status(), path).toBe(200);
  return response.text();
};
/** The Markdown without its code. */
const proseOf = (markdown: string) =>
  markdown.replace(/^( *)(`{3,}).*\n[\s\S]*?^\1\2$/gm, '').replace(/(?<!\[)`[^`\n]*`/g, '');
const linksOf = (markdown: string) =>
  [...proseOf(markdown).matchAll(/\]\(([^)\s]+)/g)].map(([, link = '']) => link);

test('the sitemap has each page without "noindex", and only these', async ({ page, request }) => {
  const origin = await originOf(page);
  const sitemap = await read(request, '/sitemap.xml');
  const addresses = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);
  const paths = PAGES.map((path) => path.split('?')[0] ?? '');
  const expected = await Promise.all(
    paths.map(async (path) => {
      const html = await (await request.get(path, { failOnStatusCode: false })).text();
      return html.includes('<meta name="robots" content="noindex"') ? [] : [origin + path];
    }),
  );
  expect(expected.flat().length).toBeGreaterThan(DOCS.length);
  expect(addresses.sort()).toEqual(expected.flat().sort());
  expect(addresses).not.toContain(`${origin}/404`);
  const isXml = await page.evaluate((text) => {
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    return !xml.querySelector('parsererror') && xml.documentElement.localName === 'urlset';
  }, sitemap);
  expect(isXml).toBe(true);
});

test('robots.txt permits all crawlers, and has the address of the sitemap', async ({
  page,
  request,
}) => {
  const origin = await originOf(page);
  expect(await read(request, '/robots.txt')).toBe(
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
});

test('each page of the documentation has Markdown with links that work', async ({
  page,
  request,
}) => {
  const origin = await originOf(page);
  const opened = new Set<string>();
  for (const path of DOCS) {
    const markdown = await read(request, `${path}.md`);
    expect(markdown, path).toMatch(/^# /);
    const source = readFileSync(join(folder, `${path}.md`), 'utf8');
    const headings = (text: string) => proseOf(text).match(/^## .+$/gm) ?? [];
    expect(headings(markdown), path).toEqual(headings(source));
    for (const link of linksOf(markdown)) {
      expect(link, path).toMatch(/^(?:https?:|mailto:)/);
      if (!link.startsWith(origin)) continue;
      const target = new URL(link).pathname;
      if (DOCS.includes(target)) throw new Error(`${path}.md has a link to the HTML of ${target}`);
      opened.add(target);
    }
  }
  expect(opened.size).toBeGreaterThan(20);
  for (const target of opened) await read(request, target);
});

test('the Markdown of a page has each file that the page shows in a tab', async ({ request }) => {
  let count = 0;
  for (const path of DOCS) {
    const html = await read(request, path);
    const markdown = await read(request, `${path}.md`);
    const names = [...html.matchAll(/<running-example[^>]* data-example="([^"]+)"/g)];
    for (const [, name = ''] of names) {
      for (const file of [`${name}.ts`, 'index.html', `${name}.css`]) {
        if (!html.includes(`id="${file}-tab-${name}"`)) continue;
        count++;
        const code = readFileSync(join(root, 'examples', name, file), 'utf8').trim();
        expect(markdown, `${path}: ${name}/${file}`).toContain(`\n${code}\n\`\`\``);
      }
    }
  }
  expect(count).toBeGreaterThan(50);
});

test('the Markdown of the benchmarks has each recorded median in a table', async ({ request }) => {
  const markdown = await read(request, '/more/benchmarks.md');
  const rows = markdown.split('\n').filter((line) => line.startsWith('| '));
  for (const name of ['enhancers', 'signals']) {
    const file = JSON.parse(readFileSync(join(root, `benchmarks/results/${name}.json`), 'utf8'));
    for (const one of file.cases) {
      // The table with the reasons also has the names of the cases.
      const row = rows.find(
        (line) => line.startsWith(`| ${one.name} |`) && /\d (?:ms|KB)/.test(line),
      );
      const text = row?.replaceAll(',', '') ?? '';
      const results: {
        script?: number;
        total?: number;
        bytes?: number;
        ms?: number;
        levels?: number[];
      }[] = Object.values(one.libraries ?? one.engines);
      expect(text.split(' | ').length, one.name).toBe(results.length + 1);
      for (const { script, total, bytes, ms, levels } of results) {
        const expected =
          script !== undefined && total !== undefined
            ? `${script.toFixed(2)} ms (${total.toFixed(2)} with layout)`
            : ms === undefined
              ? `${Math.round((bytes ?? 0) / 1024)} KB`
              : `${ms.toFixed(3)} ms`;
        const detail = levels ? ` (${levels.map((level) => level.toFixed(3)).join(' or ')})` : '';
        expect(text, one.name).toContain(`| ${expected}${detail} |`);
      }
    }
    for (const size of Object.values<number>(file.sizes ?? {})) {
      expect(markdown.replaceAll(',', '')).toContain(`| ${size} bytes |`);
    }
    expect(markdown).toContain(file.commit);
  }
});

test('llms.txt has a link with a description to the Markdown of each page', async ({
  page,
  request,
}) => {
  const origin = await originOf(page);
  const text = await read(request, '/llms.txt');
  expect(text).toMatch(/^# Swarupa\n\n> .+\n/);
  const links = [...text.matchAll(/^- \[.+\]\((.+)\): .{20,}$/gm)].map(([, link]) => link);
  expect(links.sort()).toEqual(DOCS.map((path) => `${origin}${path}.md`).sort());
});

test('llms-full.txt has the Markdown of each page', async ({ request }) => {
  const text = await read(request, '/llms-full.txt');
  for (const path of DOCS) {
    expect(text, path).toContain(`${path}\n\n${(await read(request, `${path}.md`)).trim()}\n`);
  }
});

test('only a page of the documentation names its Markdown', async ({ page, request }) => {
  const origin = await originOf(page);
  for (const path of PAGES) {
    const html = await (await request.get(path, { failOnStatusCode: false })).text();
    const [link, ...others] = html.match(/<link rel="alternate"[^>]*>/g) ?? [];
    expect(others).toEqual([]);
    if (!DOCS.includes(path)) expect(link, path).toBeUndefined();
    else {
      expect(link, path).toContain('type="text/markdown"');
      expect(link, path).toContain(`href="${origin}${path}.md"`);
    }
  }
});

test('"Text for LLMs" in the footer opens llms.txt', async ({ page, browserName, errors }) => {
  await open(page, '/guide');
  expect(errors).toEqual([]);
  await page.getByRole('contentinfo').getByRole('link', { name: 'Text for LLMs' }).click();
  await expect(page).toHaveURL('/llms.txt');
  await expect(page.locator('body')).toContainText('# Swarupa');
  // WebKit shows a text file with a style of its own, and reports that the policy of the test stops it.
  if (browserName === 'webkit') errors.length = 0;
});
