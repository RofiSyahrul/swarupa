/**
 * Thank each author one time for each version in the changelogs of the packages.
 * `pnpm version-packages` runs it after `changeset version`.
 * Usage: node scripts/thank-authors/main.ts
 */
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { thankOnce } from './rules.ts';

const packages = join(import.meta.dirname, '..', '..', 'packages');

for (const file of globSync('*/CHANGELOG.md', { cwd: packages })) {
  const path = join(packages, file);
  writeFileSync(path, thankOnce(readFileSync(path, 'utf8')));
}
