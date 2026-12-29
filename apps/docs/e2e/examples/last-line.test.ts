import { expect, openExample, test } from '../site.ts';

test('the text follows the last line, down and up again', async ({ page }) => {
  const example = await openExample(page, '/api/setup/read-visible', 'last-line', 'Last line');
  const output = example.getByRole('status');
  const box = example.getByRole('region', { name: 'Lines' });
  await box.scrollIntoViewIfNeeded();
  await expect(output).toHaveText('not in view');
  await box.evaluate((area) => area.scrollTo(0, area.scrollHeight));
  await expect(output).toHaveText('in view');
  await box.evaluate((area) => area.scrollTo(0, 0));
  await expect(output).toHaveText('not in view');
});
