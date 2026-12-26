import { expect, openExample, test } from '../site.ts';

test('the rows of the server stay, and the user adds and removes tasks', async ({ page }) => {
  const example = await openExample(page, '/api/page/each', 'task-list', 'Task list');
  const names = example.getByRole('listitem').locator('.name');
  await expect(names).toHaveText(['Water the plants', 'Repair the lamp']);
  const field = example.getByLabel('New task');
  await field.fill('Buy bread');
  await field.press('Enter');
  await expect(names).toHaveText(['Water the plants', 'Repair the lamp', 'Buy bread']);
  await expect(field).toHaveValue('');
  await example.getByRole('button', { name: 'Remove Water the plants' }).click();
  await expect(field).toBeFocused();
  await example.getByRole('button', { name: 'Remove Buy bread' }).click();
  await expect(names).toHaveText(['Repair the lamp']);
});
