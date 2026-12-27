/** The headers of the preview server, which applies `_headers` as Cloudflare does. */
import { BUILT_FILES, expect, test } from './site.ts';

const POLICY =
  "default-src 'self'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

for (const [title, path] of [
  ['a static page', '/guide'],
  ['a page from the Worker', '/cities?city=an'],
  ['an address that does not exist', '/guide/nothing'],
  ['the Markdown of a page', '/guide/forms.md'],
  ['a file of the build', BUILT_FILES[0] ?? ''],
] as const) {
  test(`${title} has the security headers`, async ({ request }) => {
    const headers = (await request.get(path, { failOnStatusCode: false })).headers();
    expect(headers['content-security-policy']).toBe(POLICY);
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['strict-transport-security']).toBe('max-age=31536000');
    expect(headers['x-robots-tag']).toBeUndefined();
  });
}

test('the answer of the search has the security headers', async ({ request }) => {
  const response = await request.post('/_actions/search', { data: { query: 'form' } });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-security-policy']).toBe(POLICY);
});

test('a Markdown file names its HTML page for a search engine', async ({ page, request }) => {
  await page.goto('/guide/forms');
  const address = await page.locator('link[rel=canonical]').getAttribute('href');
  const headers = (await request.get('/guide/forms.md')).headers();
  expect(headers.link).toBe(`<${address}>; rel="canonical"`);
  expect(headers['content-type']).toBe('text/markdown; charset=utf-8');
});

test('a text file names its charset', async ({ request }) => {
  const headers = (await request.get('/llms.txt')).headers();
  expect(headers['content-type']).toBe('text/plain; charset=utf-8');
  expect(headers.link).toBeUndefined();
});

test('a built file stays in the cache of the browser', async ({ request }) => {
  const headers = (await request.get(BUILT_FILES[0] ?? '')).headers();
  expect(headers['cache-control']).toBe('public, max-age=31536000, immutable');
});
