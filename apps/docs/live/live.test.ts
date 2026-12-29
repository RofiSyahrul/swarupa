/** Opens each page of the deployed site, and compares it with the build on this computer. */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { ASSETS, BUILT_FILES, expect, open, PAGES, test } from '../e2e/site.ts';
import { responseHeaders } from '../src/lib/headers.ts';

const { SITE_URL, SITE_PREVIEW } = process.env;
if (!SITE_URL) throw new Error('Set SITE_URL to the address of the deployed site');

const MARKDOWN = /\.md$/;
const BUILT_FILE = /\/_astro\/[\w/-]+\.\w+/g;
const isPreview = SITE_PREVIEW === 'true';
const TEXT_FILES = globSync('**/*.{md,txt}', { cwd: ASSETS }).map(
  (file) => `/${file.replaceAll('\\', '/')}`,
);
const FONTS = BUILT_FILES.filter((file) => file.endsWith('.woff2'));

const fileOf = (path: string) => {
  if (path === '/') return join(ASSETS, 'index.html');
  return join(ASSETS, TEXT_FILES.includes(path) ? path : `${path}.html`);
};

/** Says yes if `text` is the page or the text file of this build. */
function isThisBuild(path: string, text: string): boolean {
  const file = fileOf(path);
  if (existsSync(file)) return text === readFileSync(file, 'utf8');
  // The Worker renders this page. The names of its files change with their content.
  const files = text.match(BUILT_FILE) ?? [];
  return files.length > 0 && files.every((name) => BUILT_FILES.includes(name));
}

/** Waits until the site gives this build. A new address can also fail for a short time. */
async function getNew(request: APIRequestContext, path: string): Promise<APIResponse> {
  let response: APIResponse | undefined;
  await expect(async () => {
    response = await request.get(path, { failOnStatusCode: false });
    if (path !== '/404') expect(response.status(), path).toBe(200);
    expect(isThisBuild(path, await response.text()), `${path} is from this build`).toBe(true);
  }).toPass({ timeout: 60_000 });
  if (!response) throw new Error(`${path} has no response`);
  return response;
}

/**
 * Asks again while the answer is old, for a limited time. Directly after a deploy, Cloudflare can
 * give the version before, also if it gave the new one a moment before.
 */
async function getAgain(
  get: () => Promise<APIResponse>,
  isOld: (response: APIResponse) => boolean | Promise<boolean>,
): Promise<APIResponse> {
  const end = Date.now() + 30_000;
  let response = await get();
  while ((await isOld(response)) && Date.now() < end) {
    await setTimeout(500);
    response = await get();
  }
  return response;
}

/** Gets a built file. The version before does not have it, and answers 404. */
const getBuiltFile = (get: () => Promise<APIResponse>) =>
  getAgain(get, (response) => response.status() === 404);

/** The version before has a different page, or none. Each other status is an error of this build. */
async function isOldPage(path: string, response: APIResponse): Promise<boolean> {
  const isMissing = response.status() === 404;
  if (isMissing && path !== '/404') return true;
  if (!isMissing && !response.ok()) return false;
  return !isThisBuild(path, await response.text());
}

const expectHeaders = (response: APIResponse) => {
  const headers = response.headers();
  for (const [name, value] of Object.entries(responseHeaders({ isPreview }))) {
    // Cloudflare adds "noindex" to a preview too.
    if (name === 'X-Robots-Tag') expect(headers['x-robots-tag'], name).toContain(value);
    else expect(headers[name.toLowerCase()], name).toBe(value);
  }
  if (!isPreview) expect(headers['x-robots-tag']).toBeUndefined();
};

for (const path of PAGES) {
  test(`${path} is the page of this build, without an error`, async ({ page, request, errors }) => {
    expectHeaders(await getNew(request, path));
    // Only an old page and a missing file get more time. Each other error fails the test at once.
    await page.route(new URL(path, SITE_URL).href, async (route) => {
      const response = await getAgain(
        () => route.fetch(),
        (answer) => isOldPage(path, answer),
      );
      if (!(await isOldPage(path, response))) return route.fulfill({ response });
      errors.push(`${path} is still from the version before`);
      return route.abort();
    });
    await page.route('**/_astro/**', async (route) =>
      route.fulfill({ response: await getBuiltFile(() => route.fetch()) }),
    );
    await open(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // The script of an example loads last. Without this wait, the test can end while the file is missing.
    await page.waitForLoadState('networkidle');
  });
}

test('each text file has its charset, and Markdown names its HTML page', async ({ request }) => {
  expect(TEXT_FILES.length).toBeGreaterThan(30);
  for (const path of TEXT_FILES) {
    const response = await getNew(request, path);
    expectHeaders(response);
    const { link, 'content-type': type } = response.headers();
    const isMarkdown = path.endsWith('.md');
    expect(type, path).toBe(`text/${isMarkdown ? 'markdown' : 'plain'}; charset=utf-8`);
    const address = new URL(path.replace(MARKDOWN, ''), SITE_URL);
    expect(link, path).toBe(isMarkdown ? `<${address}>; rel="canonical"` : undefined);
  }
});

test('a font has no "Vary: Origin"', async ({ request }) => {
  expect(FONTS.length).toBeGreaterThan(0);
  await getNew(request, '/');
  for (const path of FONTS) {
    // The browser sends an `Origin` for a preload.
    const headers = { Origin: new URL(SITE_URL).origin };
    const response = await getBuiltFile(() => request.get(path, { headers }));
    expect(response.status(), path).toBe(200);
    // WebKit loads a font with this header two times.
    expect(response.headers().vary ?? '', path).not.toMatch(/origin/i);
  }
});
