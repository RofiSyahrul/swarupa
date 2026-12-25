import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { createSocialImages } from './social-image.ts';

const draw = createSocialImages(join(import.meta.dirname, '../../../../../docs'));
const long = 'Keeps a part of the page equal to signals, also when a component moves. '.repeat(6);

test('an image is a PNG with the size that the social networks want', async () => {
  const { format, width, height } = await sharp(
    await draw({ title: 'Events', description: 'Listen to an event.' }),
  ).metadata();
  assert.deepEqual({ format, width, height }, { format: 'png', width: 1200, height: 630 });
});

test('each title has its own image', async () => {
  const [first, second] = await Promise.all(
    ['Events', 'Forms'].map((title) => draw({ title, description: 'The same text.' })),
  );
  assert.ok(first && second && !first.equals(second));
});

test('a long text stays in the image', async () => {
  const image = await draw({ title: 'A long title for a page '.repeat(5), description: long });
  // The border around the text has only the color of the background.
  for (const box of [
    { left: 1130, top: 0, width: 70, height: 630 },
    { left: 0, top: 590, width: 1200, height: 40 },
  ]) {
    const { channels } = await sharp(await sharp(image).extract(box).toBuffer()).stats();
    assert.ok(
      channels.every(({ min, max }) => min === max),
      JSON.stringify(box),
    );
  }
});
