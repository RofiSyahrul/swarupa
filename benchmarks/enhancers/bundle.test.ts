import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { measureSize } from './bundle.ts';

const sizeOf = (library: string) => measureSize(join(import.meta.dirname, 'libraries', library));

test('the size has the components and the library code that they use, and not the runner', async () => {
  const [plain, swarupa] = [await sizeOf('plain-javascript'), await sizeOf('swarupa')];
  // The code of the runner alone is larger than this.
  assert.ok(plain < 700, `${plain} bytes`);
  assert.ok(swarupa > plain + 1000, `${swarupa} bytes`);
  // ADR 0008 has this limit for the full library, and the components are smaller than the rest.
  assert.ok(swarupa < 5120, `${swarupa} bytes`);
});
