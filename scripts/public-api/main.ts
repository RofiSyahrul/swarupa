/**
 * Compare `docs/public-api.md` with the public API of the packages. With `--update`, write it.
 * Usage: node scripts/public-api/main.ts [--update]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';
import plugin from 'swarupa-lint';
import { compareApi, makeApi, readTypes, type Section } from './rules.ts';

const PACKAGE_NAME = /^[^./]/;
const LINT = 'swarupa-lint';

const root = join(import.meta.dirname, '..', '..');
const packages = join(root, 'packages');
const file = join(root, 'docs', 'public-api.md');

const readJson = (...path: string[]) => JSON.parse(readFileSync(join(packages, ...path), 'utf8'));
/** The name that a user imports: `./node` of `swarupa-testing` is `swarupa-testing/node`. */
const entryName = (name: string, entry: string) => `${name}${entry.slice(1)}`;

/** With the rules of this repo, so a long signature has one parameter on each line. */
const format = (code: string, extension: string) =>
  execFileSync(
    join(root, 'node_modules', '.bin', 'biome'),
    ['format', `--stdin-file-path=api.${extension}`],
    { cwd: root, encoding: 'utf8', input: code },
  );

/** The types of one source file, as the published package has them. */
async function typesOf(name: string, input: string) {
  const cwd = join(packages, name);
  const { output } = await build({
    cwd,
    input,
    external: PACKAGE_NAME,
    logLevel: 'warn',
    write: false,
    plugins: [dts({ cwd, tsconfig: join(cwd, 'tsconfig.json'), dtsOnly: true })],
  });
  return readTypes(output[0].code);
}

const typeBlock = (declarations: string[], text?: string) =>
  declarations.length > 0
    ? [{ text, language: 'ts' as const, code: format(declarations.join('\n\n'), 'd.ts') }]
    : [];

function typedPackage(name: string): Promise<Section>[] {
  const entries: Record<string, string> = readJson(name, 'package.json').exports;
  return Object.entries(entries).map(async ([entry, source]) => {
    const { exported, used } = await typesOf(name, source);
    return {
      title: entryName(name, entry),
      blocks: [
        ...typeBlock(exported),
        ...typeBlock(used, 'Types that the exports use. Other code cannot import them.'),
      ],
    };
  });
}

/** `swarupa-lint` has no functions for users. Its API is the names that they write in their config. */
async function lintPackage(): Promise<Section> {
  const { bin, exports } = readJson(LINT, 'package.json');
  const manifest = readJson(LINT, 'biome-manifest.json');
  const biomeRules: Record<string, string>[] = manifest.plugins.rules;
  const names = {
    commands: Object.keys(bin),
    entries: Object.keys(exports).map((entry) => entryName(LINT, entry)),
    biomePlugins: biomeRules.flatMap(Object.keys).map((rule) => `${LINT}/${rule}`),
    // The option schemas of each rule, in the format of ESLint.
    rules: Object.fromEntries(
      Object.keys(plugin.rules)
        .sort()
        .map((rule) => [`${plugin.meta.name}/${rule}`, plugin.rules[rule]?.meta.schema]),
    ),
  };
  const { exported } = await typesOf(LINT, './src/settings.ts');
  return {
    title: LINT,
    blocks: [
      {
        text: 'The names that a user writes, and the JSON schemas for the options of each rule.',
        language: 'json',
        code: format(JSON.stringify(names), 'json'),
      },
      ...typeBlock(exported, 'The field in `package.json` that the command reads.'),
    ],
  };
}

const { update } = parseArgs({ options: { update: { type: 'boolean', default: false } } }).values;
const sections = await Promise.all(
  readdirSync(packages)
    .sort()
    .flatMap((name) => (name === LINT ? lintPackage() : typedPackage(name))),
);
const api = makeApi(sections);
if (update) {
  writeFileSync(file, api);
  console.log('✓ docs/public-api.md has the public API of the code');
} else {
  const problem = compareApi(existsSync(file) ? readFileSync(file, 'utf8') : '', api);
  if (problem === null) {
    console.log('✓ docs/public-api.md agrees with the code');
  } else {
    console.error(problem);
    process.exitCode = 1;
  }
}
