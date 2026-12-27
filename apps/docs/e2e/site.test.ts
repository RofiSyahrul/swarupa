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
