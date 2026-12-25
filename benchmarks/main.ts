/**
 * Run the benchmarks. Each one prints a table of medians, and writes a JSON file.
 * Usage: pnpm bench [signals | enhancers] [--quick | --record]
 *   --quick   Check that all cases work. The times are not useful.
 *   --record  Write the results for the documentation.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const BENCHMARKS = ['signals', 'enhancers'];

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith('-'));
const options = args.filter((arg) => arg.startsWith('-'));

for (const name of names) {
  if (!BENCHMARKS.includes(name)) {
    throw new Error(
      `There is no benchmark "${name}". The benchmarks are: ${BENCHMARKS.join(', ')}`,
    );
  }
}

for (const name of names.length > 0 ? names : BENCHMARKS) {
  const file = join(import.meta.dirname, name, 'main.ts');
  const { status } = spawnSync(process.execPath, [file, ...options], { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}
