/**
 * Check that each container image of Playwright has the version of `@playwright/test` in a lockfile.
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
  ['pnpm-lock.yaml', 'tests/old-browsers/pnpm-lock.yaml'].map(read),
);

for (const { file, message } of problems) console.error(`${file}: ${message}`);
if (problems.length > 0) process.exitCode = 1;
else console.log('✓ The images of Playwright have the versions of @playwright/test');
