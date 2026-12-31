/** A small project on the disk, and the real linters that check it. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { ESLint, type Linter } from 'eslint';

const packageRoot = join(import.meta.dirname, '..', '..');

export interface Found {
  file: string;
  line: number;
  message: string;
}

/** Write the files, and install `swarupa-lint` in the project. Returns its folder. */
export function createProject(files: Record<string, string>): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'swarupa-lint-')));
  const all = { 'package.json': '{ "type": "module" }', ...files };
  for (const [file, content] of Object.entries(all)) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  symlinkSync(packageRoot, join(root, 'node_modules', 'swarupa-lint'));
  return root;
}

export const removeProject = (root: string) => rmSync(root, { recursive: true });

/** Run a command of a dependency of this package. */
function run(root: string, command: string, args: string[]) {
  const path = join(packageRoot, 'node_modules', '.bin', command);
  return spawnSync(path, args, { cwd: root, encoding: 'utf8' });
}

/** Run the command of this package. */
export function runCommand(root: string) {
  const command = join(packageRoot, 'src', 'command.ts');
  return spawnSync(process.execPath, [command], { cwd: root, encoding: 'utf8' });
}

type Rules = Record<string, unknown>;

/** The rules have the names that a user writes, for example `swarupa/use-define`. */
export async function runEslint(root: string, rules: Rules): Promise<Found[]> {
  const { default: plugin } = await import('../index.ts');
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: {
      files: ['**/*.js'],
      plugins: { swarupa: plugin },
      rules: rules as Linter.RulesRecord,
    },
  });
  const results = await eslint.lintFiles(['**/*.js']);
  return results.flatMap(({ filePath, messages }) =>
    messages.map(({ line, message }) => ({ file: relative(root, filePath), line, message })),
  );
}

export function runOxlint(root: string, rules: Rules): Found[] {
  const config = {
    jsPlugins: ['swarupa-lint'],
    categories: { correctness: 'off' },
    // Oxlint follows the link to this package, which has the build of `swarupa` in its node_modules.
    ignorePatterns: ['node_modules'],
    // Oxlint also reads the scripts in .astro files.
    overrides: [{ files: ['**/*.js'], rules }],
  };
  writeFileSync(join(root, '.oxlintrc.json'), JSON.stringify(config));
  const { stdout, stderr } = run(root, 'oxlint', ['--format', 'json', '.']);
  if (!stdout.startsWith('{')) throw new Error(`Oxlint failed: ${stdout}${stderr}`);
  const { diagnostics } = JSON.parse(stdout) as {
    diagnostics: { message: string; filename: string; labels: { span: { line: number } }[] }[];
  };
  return diagnostics.map(({ filename, labels, message }) => ({
    file: filename,
    line: labels[0]?.span.line ?? 0,
    message,
  }));
}

export function runBiome(root: string): Found[] {
  const config = { linter: { rules: { preset: 'none' } }, plugins: ['swarupa-lint/useDefine'] };
  writeFileSync(join(root, 'biome.json'), JSON.stringify(config));
  const { stdout, stderr } = run(root, 'biome', ['lint', '--reporter=json', '.']);
  if (!stdout.startsWith('{')) throw new Error(`Biome failed: ${stdout}${stderr}`);
  const { diagnostics } = JSON.parse(stdout) as {
    diagnostics: { message: string; location: { path: string; start: { line: number } } }[];
  };
  return diagnostics.map(({ location, message }) => ({
    file: location.path,
    line: location.start.line,
    message,
  }));
}
