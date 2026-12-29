import { expect, openExample, test } from '../site.ts';

test('a question gets a mark after it opens, and keeps it', async ({ page }) => {
  const example = await openExample(page, '/api/setup/delegate', 'question-list', 'Question list');
  const marked = example.locator('details.is-read');
  const question = example.getByText('Where can I park?');
  await expect(marked).toHaveCount(0);
  await question.click();
  await expect(marked).toHaveCount(1);
  await expect(marked).toContainText('Where can I park?');
  await question.click();
  await expect(example.getByText('Behind the building.')).toBeHidden();
  await expect(marked).toHaveCount(1);
});
