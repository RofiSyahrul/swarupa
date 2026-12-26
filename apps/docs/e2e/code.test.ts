import { expect, open, PAGES, test } from './site.ts';

const COLORS = {
  light: {
    keyword: 'rgb(59, 85, 156)',
    string: 'rgb(134, 100, 74)',
    function: 'rgb(34, 105, 90)',
    type: 'rgb(107, 72, 156)',
    number: 'rgb(163, 82, 0)',
    parameter: 'rgb(154, 53, 96)',
    property: 'rgb(85, 101, 31)',
    variable: 'rgb(29, 26, 24)',
    comment: 'rgb(98, 90, 83)',
    punctuation: 'rgb(98, 90, 83)',
    tag: 'rgb(59, 85, 156)',
    'bracket-first': 'rgb(143, 90, 0)',
    'bracket-second': 'rgb(138, 63, 154)',
    'bracket-third': 'rgb(31, 102, 153)',
  },
  dark: {
    keyword: 'rgb(169, 189, 240)',
    string: 'rgb(205, 169, 136)',
    function: 'rgb(134, 205, 184)',
    type: 'rgb(203, 178, 242)',
    number: 'rgb(240, 179, 107)',
    parameter: 'rgb(242, 167, 195)',
    property: 'rgb(195, 207, 140)',
    variable: 'rgb(242, 239, 236)',
    comment: 'rgb(176, 167, 159)',
    punctuation: 'rgb(176, 167, 159)',
    tag: 'rgb(169, 189, 240)',
    'bracket-first': 'rgb(234, 192, 107)',
    'bracket-second': 'rgb(224, 163, 236)',
    'bracket-third': 'rgb(134, 197, 239)',
  },
};

for (const colorScheme of ['light', 'dark'] as const) {
  test(`each role in the code has its color in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, '/api/page/each');
    for (const [role, color] of Object.entries(COLORS[colorScheme])) {
      const word = page.locator(`main .code-${role}`).first();
      await expect(word, role).toHaveCSS('color', color);
    }
    await expect(page.locator('main .code-tag').first()).toHaveCSS('font-weight', '700');
  });
}

test('the pages have no inline style and no bracket without its partner', async ({ request }) => {
  for (const path of PAGES) {
    const html = await (await request.get(path, { failOnStatusCode: false })).text();
    expect(html, path).not.toMatch(/<[^>]+ style=/);
    expect(html, path).not.toContain('code-bracket-error');
  }
});

test('the browser gets no script for the colors of the code', async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.text());
  });
  await open(page, '/api/page/each');
  const code = (await Promise.all(scripts)).join('\n');
  expect(code).toContain('running-example');
  expect(code).not.toMatch(/shiki|code-bracket|textmate/i);
});
