import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { TAGLINE } from './tagline.ts';

/** The logo, the badges and the title do not start with a letter. */
const FIRST_PARAGRAPH = /^[a-z].*$/im;
const IMAGE_NAME = /aria-label="([^"]+)"/;

const root = join(import.meta.dirname, '../../../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

test('npm shows the tagline as the description of swarupa', () => {
  assert.equal(JSON.parse(read('packages/swarupa/package.json')).description, TAGLINE);
});

for (const path of ['README.md', 'packages/swarupa/README.md']) {
  test(`${path} starts its first paragraph with the tagline`, () => {
    const paragraph = FIRST_PARAGRAPH.exec(read(path))?.[0];
    assert.ok(paragraph?.startsWith(`${TAGLINE} `), paragraph);
  });
}

test('the preview image for GitHub has the tagline in its name', () => {
  // The words in the image are outlines, so the name is the only text in the file.
  const name = IMAGE_NAME.exec(read('docs/brand/social-preview.svg'))?.[1];
  assert.equal(name, `swarupa: ${TAGLINE}`);
});
