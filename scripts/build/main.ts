/**
 * Build `dist/` of each package: ES modules, their types, and the minified file of `swarupa`.
 * Usage: node scripts/build/main.ts
 */
import { join } from 'node:path';
import { type BuildOptions, build } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';
import { browserCode } from './browser-code.ts';

const PACKAGE_NAME = /^[^./]/;

const folderOf = (name: string) => join(import.meta.dirname, '..', '..', 'packages', name);

/** ES modules, with types for `index` only. The dependencies stay imports. */
function modules(name: string, entries: string[], options: BuildOptions): BuildOptions {
  const cwd = folderOf(name);
  return {
    ...options,
    cwd,
    input: Object.fromEntries(entries.map((entry) => [entry, `src/${entry}.ts`])),
    external: PACKAGE_NAME,
    plugins: [dts({ cwd, entry: 'src/index.ts', tsconfig: join(cwd, 'tsconfig.json') })],
    output: { dir: join(cwd, 'dist'), format: 'esm', cleanDir: true },
  };
}

const minified = browserCode(folderOf('swarupa'));

const builds: BuildOptions[] = [
  modules('swarupa', ['index'], { platform: 'browser', transform: { target: 'es2022' } }),
  { ...minified, output: { ...minified.output, dir: join(folderOf('swarupa'), 'dist') } },
  modules('swarupa-lint', ['index', 'command'], {
    platform: 'node',
    transform: { target: 'node24' },
  }),
];

// In sequence, because the first build of a package empties its folder.
for (const options of builds) await build(options);
