/** Asks each address in `REDIRECT_FROM` for each page of the site, and does not follow the redirect. */
import { expect, test } from '@playwright/test';
import { PAGES, TEXT_FILES } from '../e2e/site.ts';
import { SITE } from '../src/lib/links.ts';

const { REDIRECT_FROM } = process.env;
if (!REDIRECT_FROM)
  throw new Error('Set REDIRECT_FROM to the addresses, with a space between them');

/** The first certificate of a domain can need some minutes. Until then, the address gives no answer. */
const FIRST_ANSWER = 10 * 60_000;
/** Directly after a deploy, Cloudflare can give the version before. */
const NEW_VERSION = 60_000;

for (const address of REDIRECT_FROM.split(' ')) {
  test(`${address} redirects each page to the same page of the site`, async ({ request }) => {
    test.setTimeout(FIRST_ANSWER + 5 * 60_000);
    const get = (path: string) => request.get(`${address}${path}`, { maxRedirects: 0 });

    // A wrong answer also ends this wait, so that it fails soon.
    await expect(() => get('/')).toPass({ timeout: FIRST_ANSWER });
    for (const path of [...PAGES, ...TEXT_FILES]) {
      await expect(async () => {
        const response = await get(path);
        expect(response.status(), path).toBe(301);
        expect(response.headers().location, path).toBe(`${SITE}${path}`);
      }).toPass({ timeout: NEW_VERSION });
    }
  });
}
