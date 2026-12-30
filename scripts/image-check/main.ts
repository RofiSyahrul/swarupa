/**
 * Check that the container image of Playwright has the version of `@playwright/test`.
 * Usage: node scripts/image-check/main.ts
 */
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkImages } from './rules.ts';

const root = join(import.meta.dirname, '..', '..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');

const files = globSync('.github/**/*.yml', { cwd: root });
const problems = checkImages(
  new Map(files.map((file) => [file, read(file)])),
  read('pnpm-lock.yaml'),
);

for (const { file, message } of problems) console.error(`${file}: ${message}`);
if (problems.length > 0) process.exitCode = 1;
else console.log('✓ The image of Playwright has the version of @playwright/test');
