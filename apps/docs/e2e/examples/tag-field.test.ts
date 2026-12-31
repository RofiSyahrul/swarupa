import { expect, openExample, test } from '../site.ts';

/** Firefox writes this also when it gives the focus to the input in the component. */
const NOT_FOCUSABLE = /The invalid form control with name=‘tags’ is not focusable/;

test('the form sends the tags, and refuses to send none', async ({ page, errors }) => {
  const example = await openExample(page, '/guide/forms', 'tag-field', 'Tag field');
  const input = example.getByLabel('New tag');
  const tags = example.getByRole('listitem').locator('.tag');
  const send = example.getByRole('button', { name: 'Send' });
  const status = example.getByRole('status');

  await input.fill('Pirates');
  await input.press('Enter');
  await input.fill('Sea, ships');
  await example.getByRole('button', { name: 'Add' }).click();
  await expect(tags).toHaveText(['Manga', 'Pirates', 'Sea ships']);
  await expect(status).toHaveText('');
  await example.getByRole('button', { name: 'Remove Manga' }).click();
  await expect(input).toBeFocused();
  await send.click();
  await expect(status).toHaveText('The form sends: tags=Pirates,Sea ships');

  await example.getByRole('button', { name: 'Remove Pirates' }).click();
  await example.getByRole('button', { name: 'Remove Sea ships' }).click();
  await send.click();
  await expect(input).toBeFocused();
  await expect(status).toHaveText('The form sends: tags=Pirates,Sea ships');

  // In Firefox, the message of the browser covers the buttons until the user types.
  await input.fill('Islands');
  await input.press('Enter');
  await expect(tags).toHaveText(['Islands']);
  await example.getByRole('button', { name: 'Reset' }).click();
  await expect(tags).toHaveText(['Manga']);
  await send.click();
  await expect(status).toHaveText('The form sends: tags=Manga');
  const others = errors.filter((error) => !NOT_FOCUSABLE.test(error));
  errors.splice(0, errors.length, ...others);
});

test('a tag that exists comes only one time', async ({ page }) => {
  const example = await openExample(page, '/guide/forms', 'tag-field', 'Tag field');
  await example.getByLabel('New tag').fill('Manga');
  await example.getByLabel('New tag').press('Enter');
  await expect(example.getByLabel('New tag')).toHaveValue('');
  await expect(example.getByRole('listitem')).toHaveCount(1);
});
