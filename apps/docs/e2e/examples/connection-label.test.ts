import { expect, openExample, test } from '../site.ts';

test('the text follows the network', async ({ page, context }) => {
  const example = await openExample(
    page,
    '/api/setup/read-on-event',
    'connection-label',
    'Connection label',
  );
  const output = example.getByRole('status');
  await expect(output).toHaveText('online');
  await context.setOffline(true);
  await expect(output).toHaveText('offline');
  await context.setOffline(false);
  await expect(output).toHaveText('online');
});
