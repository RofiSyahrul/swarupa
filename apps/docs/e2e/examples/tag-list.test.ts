import { expect, openExample, test } from '../site.ts';

test('one listener works for the first tags and the later ones', async ({ page }) => {
  const example = await openExample(page, '/api/setup/delegate', 'tag-list', 'Tag list');
  const more = example.getByRole('button', { name: 'More tags' });
  await more.click();
  await expect(more).toHaveCount(0);
  for (const name of ['Books', 'Games']) {
    const tag = example.getByRole('button', { name });
    await tag.click();
    await expect(tag).toHaveAttribute('aria-pressed', 'true');
    await tag.click();
    await expect(tag).toHaveAttribute('aria-pressed', 'false');
  }
});
