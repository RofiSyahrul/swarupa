/**
 * Run the browser tests of `packages/swarupa/` in the oldest browsers that the library supports.
 * Usage: node tests/old-browsers/main.ts [options of `playwright test`]
 *
 * An old browser works only with the Playwright of its time. The tests import `@playwright/test`, so
 * a copy of them in this folder gets the old version.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const folder = import.meta.dirname;
const library = join(folder, '..', '..', 'packages', 'swarupa');
const copy = join(folder, 'copy');

// Without this, the old Playwright deletes the browsers of the newer ones from their shared folder.
const env = { ...process.env, PLAYWRIGHT_SKIP_BROWSER_GC: '1' };

function run(args: string[]) {
  const { error, status } = spawnSync('pnpm', args, { cwd: folder, env, stdio: 'inherit' });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
}

rmSync(copy, { recursive: true, force: true });
for (const part of ['dist', 'e2e']) {
  cpSync(join(library, part), join(copy, part), { recursive: true });
}
run(['install', '--ignore-workspace', '--frozen-lockfile']);
run(['exec', 'playwright', 'install', 'chromium', 'firefox', 'webkit']);
run(['exec', 'playwright', 'test', ...process.argv.slice(2)]);
