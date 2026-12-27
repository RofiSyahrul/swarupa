import { expect, openExample, test } from '../site.ts';

test('the signal has capital letters at once, and the input has them after the change', async ({
  page,
}) => {
  const example = await openExample(page, '/api/page/bind-input', 'code-field', 'Code field');
  const field = example.getByLabel('Code');
  const code = example.getByRole('status');
  await expect(field).toHaveValue('AB-12');
  await expect(code).toHaveText('AB-12');
  await field.fill('');
  await field.pressSequentially('cd-34');
  await expect(code).toHaveText('CD-34');
  await expect(field).toHaveValue('cd-34');
  await field.blur();
  await expect(field).toHaveValue('CD-34');
});
