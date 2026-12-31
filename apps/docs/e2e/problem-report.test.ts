import type { BrowserContext, Page } from '@playwright/test';
import { expect, open, PHONE, test } from './site.ts';

const PATH = '/guide/lists';
const ISSUE = 'https://github.com/RofiSyahrul/swarupa/issues/new';
/** Firefox writes this also when it gives the focus to the button in the component. */
const NOT_FOCUSABLE = /The invalid form control with name=‘quote’ is not focusable/;

const reportOf = (page: Page) => page.locator('details', { hasText: 'Report a problem' });

/** The tests do not open GitHub. */
const answerForGitHub = (context: BrowserContext) =>
  context.route('https://github.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>New issue</title>' }),
  );

/** The names and the texts that GitHub gets in the new tab. */
async function sendReport(page: Page) {
  const newTab = page.context().waitForEvent('page');
  await reportOf(page)
    .getByRole('button', { name: /^Open the issue on GitHub/ })
    .click();
  const tab = await newTab;
  await tab.waitForURL(`${ISSUE}?*`);
  const { searchParams } = new URL(tab.url());
  await tab.close();
  return Object.fromEntries(searchParams);
}

/** Select the text of the first paragraph as a user does, with three clicks. */
const selectParagraph = (page: Page) =>
  page.locator('article > p').first().click({ clickCount: 3 });

for (const viewport of [PHONE, { width: 1440, height: 900 }]) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });

    test('a reader reports a problem with a quote', async ({ page, context }) => {
      await answerForGitHub(context);
      await open(page, PATH);
      const paragraph = (await page.locator('article > p').first().innerText()).trim();
      await selectParagraph(page);
      const report = reportOf(page);
      await report.getByText('Report a problem on this page').click();
      await report.getByRole('button', { name: 'Add the selected text' }).click();
      await expect(report.getByRole('blockquote')).toHaveText(paragraph);
      await report.getByLabel('Problem').fill('A word is missing.');
      const sent = await sendReport(page);
      expect(new URL(sent.page ?? '').pathname).toBe(PATH);
      expect(sent).toEqual({
        template: 'documentation.yml',
        page: sent.page,
        quote: paragraph,
        problem: 'A word is missing.',
      });

      await report.getByRole('button', { name: 'Remove the quote' }).click();
      await expect(report.getByRole('button', { name: 'Add the selected text' })).toBeFocused();
      await expect(report.getByRole('blockquote')).toBeHidden();
      expect(await sendReport(page)).not.toHaveProperty('quote');
    });
  });
}

test('the quote comes only from the text of the page', async ({ page }) => {
  await open(page, PATH);
  const report = reportOf(page);
  await report.getByText('Report a problem on this page').click();
  await page.evaluate(() => {
    const menu = document.querySelector('section-menu') as Element;
    getSelection()?.selectAllChildren(menu);
  });
  await report.getByRole('button', { name: 'Add the selected text' }).click();
  await expect(report.getByRole('status')).toHaveText('Select a text on this page first.');
  await expect(report.getByRole('blockquote')).toBeHidden();

  await selectParagraph(page);
  await report.getByRole('button', { name: 'Add the selected text' }).click();
  await expect(report.getByRole('blockquote')).toBeVisible();
  await expect(report.getByRole('status')).toHaveText('');

  // The same text can come again.
  await report.getByRole('button', { name: 'Remove the quote' }).click();
  await report.getByRole('button', { name: 'Add the selected text' }).click();
  await expect(report.getByRole('blockquote')).toBeVisible();

  // An old text does not replace a new selection outside the text of the page.
  await report.getByRole('button', { name: 'Remove the quote' }).click();
  await page.evaluate(() => getSelection()?.selectAllChildren(document.body));
  await report.getByRole('button', { name: 'Add the selected text' }).click();
  await expect(report.getByRole('status')).toHaveText('Select a text on this page first.');
  await expect(report.getByRole('blockquote')).toBeHidden();
});

test('a text that the reader selected before the script runs is the quote', async ({ page }) => {
  // The scripts wait until the test selected the text.
  let start = () => {};
  const isSelected = new Promise<void>((resolve) => {
    start = resolve;
  });
  await page.route('**/_astro/js/**', async (route) => {
    await isSelected;
    await route.continue();
  });
  await page.goto(PATH, { waitUntil: 'commit' });
  await page.locator('article > p').first().waitFor();
  await page.evaluate(() => {
    getSelection()?.selectAllChildren(document.querySelector('article > p') as Element);
  });
  start();
  const report = reportOf(page);
  await expect
    .poll(async () => {
      await report.evaluate((details: HTMLDetailsElement) => {
        details.open = true;
      });
      await report.getByRole('button', { name: 'Add the selected text' }).click();
      return report.getByRole('blockquote').count();
    })
    .toBe(1);
});

test('a quote that is too long does not open GitHub', async ({ page, context, errors }) => {
  await answerForGitHub(context);
  await open(page, PATH);
  const report = reportOf(page);
  await page.evaluate(() => {
    const article = document.querySelector('article') as HTMLElement;
    getSelection()?.setBaseAndExtent(article, 0, article.querySelector('h2 ~ h2') as Element, 0);
  });
  await report.getByText('Report a problem on this page').click();
  await report.getByRole('button', { name: 'Add the selected text' }).click();
  await report.getByLabel('Problem').fill('All of this is old.');
  await report.getByRole('button', { name: /^Open the issue on GitHub/ }).click();
  const remove = report.getByRole('button', { name: 'Remove the quote' });
  await expect(remove).toBeFocused();
  expect(context.pages()).toHaveLength(1);

  await remove.click();
  expect(await sendReport(page)).toMatchObject({ problem: 'All of this is old.' });
  const others = errors.filter((error) => !NOT_FOCUSABLE.test(error));
  errors.splice(0, errors.length, ...others);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form works without the quote', async ({ page, context }) => {
    await answerForGitHub(context);
    await page.goto(PATH);
    const report = reportOf(page);
    await report.getByText('Report a problem on this page').click();
    await expect(report.getByRole('button', { name: 'Add the selected text' })).toBeHidden();
    await report.getByLabel('Problem').fill('A word is missing.');
    const sent = await sendReport(page);
    expect(Object.keys(sent)).toEqual(['template', 'page', 'problem']);
  });
});
