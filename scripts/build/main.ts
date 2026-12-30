/**
 * Build `dist/` of each package: ES modules, their types, and the minified file of `swarupa`.
 * Usage: node scripts/build/main.ts
 */
import { join } from 'node:path';
import { type BuildOptions, build } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';
import { browserCode } from './browser-code.ts';
import { externalPackages, tsconfigOf, typesOnly } from './types.ts';

interface Entries {
  typed: string[];
  /** Entries that only run, such as a command. */
  untyped?: string[];
}

const folderOf = (name: string) => join(import.meta.dirname, '..', '..', 'packages', name);

// With `./`, because an entry must not look like the name of a package.
const fileOf = (entry: string) => `./src/${entry}.ts`;

/** ES modules without types. The dependencies stay imports. */
function code(name: string, entries: string[], options: BuildOptions) {
  const cwd = folderOf(name);
  return {
    ...options,
    ...externalPackages,
    cwd,
    input: Object.fromEntries(entries.map((entry) => [entry, fileOf(entry)])),
    output: { dir: join(cwd, 'dist'), format: 'esm', cleanDir: true },
  } satisfies BuildOptions;
}

/** ES modules, with types for the entries that code imports. */
function modules(name: string, entries: Entries, options: BuildOptions): BuildOptions {
  const { typed, untyped = [] } = entries;
  const cwd = folderOf(name);
  return {
    ...code(name, [...typed, ...untyped], options),
    plugins: [
      dts({ cwd, entry: typed.map((entry) => `src/${entry}.ts`), tsconfig: tsconfigOf(cwd) }),
    ],
  };
}

/**
 * One module for each source file, so a page loads only the modules that it uses (ADR 0017). The
 * types stay in one file, so they have their own build.
 */
function separateModules(name: string, entry: string, options: BuildOptions): BuildOptions[] {
  const base = code(name, [entry], options);
  return [
    { ...base, output: { ...base.output, preserveModules: true } },
    {
      ...base,
      ...typesOnly(folderOf(name)),
      output: { ...base.output, cleanDir: false },
    },
  ];
}

const minified = browserCode(folderOf('swarupa'));

const builds: BuildOptions[] = [
  ...separateModules('swarupa', 'index', { platform: 'browser', transform: { target: 'es2022' } }),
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
