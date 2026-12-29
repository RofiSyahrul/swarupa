/**
 * Build `dist/` of each package: ES modules, their types, and the minified file of `swarupa`.
 * Usage: node scripts/build/main.ts
 */
import { join } from 'node:path';
import { type BuildOptions, build } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';
import { browserCode } from './browser-code.ts';

const PACKAGE_NAME = /^[^./]/;

interface Entries {
  typed: string[];
  /** Entries that only run, such as a command. */
  untyped?: string[];
}

const folderOf = (name: string) => join(import.meta.dirname, '..', '..', 'packages', name);

/** ES modules, with types for the entries that code imports. The dependencies stay imports. */
function modules(name: string, entries: Entries, options: BuildOptions): BuildOptions {
  const cwd = folderOf(name);
  const fileOf = (entry: string) => `src/${entry}.ts`;
  const { typed, untyped = [] } = entries;
  return {
    ...options,
    cwd,
    input: Object.fromEntries([...typed, ...untyped].map((entry) => [entry, fileOf(entry)])),
    external: PACKAGE_NAME,
    plugins: [dts({ cwd, entry: typed.map(fileOf), tsconfig: join(cwd, 'tsconfig.json') })],
    output: { dir: join(cwd, 'dist'), format: 'esm', cleanDir: true },
  };
}

/**
 * As `modules()`, but with one module for each source file. A page then loads only the modules that
 * it uses (ADR 0017). The types stay in one file.
 */
function separateModules(name: string, entries: Entries, options: BuildOptions): BuildOptions[] {
  const { plugins, output, ...rest } = modules(name, entries, options);
  const cwd = folderOf(name);
  const types = dts({ cwd, tsconfig: join(cwd, 'tsconfig.json'), dtsOnly: true });
  return [
    { ...rest, output: { ...output, preserveModules: true } },
    { ...rest, external: undefined, plugins: [types], output: { ...output, cleanDir: false } },
  ];
}

const minified = browserCode(folderOf('swarupa'));

const builds: BuildOptions[] = [
  ...separateModules(
    'swarupa',
    { typed: ['index'] },
    { platform: 'browser', transform: { target: 'es2022' } },
  ),
  { ...minified, output: { ...minified.output, dir: join(folderOf('swarupa'), 'dist') } },
  modules('swarupa-testing', { typed: ['index', 'node'] }, { transform: { target: 'es2022' } }),
  modules(
    'swarupa-lint',
    { typed: ['index'], untyped: ['command'] },
    {
      platform: 'node',
      transform: { target: 'node24' },
    },
  ),
];

// In sequence, because the first build of a package empties its folder.
for (const options of builds) await build(options);
