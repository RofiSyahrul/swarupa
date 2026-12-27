import { expect, open, test } from './site.ts';

/** The text that Playwright gives for the real warning of Firefox. */
const BOUNCE_TRACKER =
  '[JavaScript Warning: "“localhost” has been classified as a bounce tracker. If it does not receive user activation within the next 3,600 seconds it will have its state purged."]';

test('only the warning of Firefox about a bounce tracker is not an error of the page', async ({
  page,
  browserName,
  errors,
}) => {
  await open(page, '/');
  const others = [
    BOUNCE_TRACKER.replace('localhost', 'example.com'),
    `${BOUNCE_TRACKER} A second text.`,
    '[JavaScript Warning: "The state of “localhost” was recently purged because it was detected as a bounce tracker."]',
    'Another warning',
  ];
  await page.evaluate(
    ([warning, texts]) => {
      for (const text of [warning, ...texts]) console.warn(text);
      console.error(warning);
      console.error('Another error');
    },
    [BOUNCE_TRACKER, others] as const,
  );
  const ignored = browserName === 'firefox' ? [] : [BOUNCE_TRACKER];
  await expect.poll(() => errors).toEqual([...ignored, ...others, BOUNCE_TRACKER, 'Another error']);
  errors.length = 0;
});

test('only the preload warning for CSS is not an error of the page', async ({ page, errors }) => {
  await open(page, '/');
  const warningFor = (file: string) =>
    `The resource http://localhost:4521/_astro/${file} was preloaded using link preload but not used within a few seconds from the window's load event. Please make sure it has an appropriate \`as\` value and it is preloaded intentionally.`;
  const others = [warningFor('woff2/a.woff2'), warningFor('js/a.js'), 'Another warning'];
  const ignored = warningFor('css/a.css');
  await page.evaluate(
    ([warning, texts]) => {
      for (const text of [warning, ...texts]) console.warn(text);
      console.error(warning);
    },
    [ignored, others] as const,
  );
  await expect.poll(() => errors).toEqual([...others, ignored]);
  errors.length = 0;
});
