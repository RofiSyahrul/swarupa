#!/usr/bin/env node
/**
 * Check the selectors of the scripts that `swarupa-lint` in `package.json` names.
 * Usage: swarupa-lint
 */
import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseSync, Visitor } from 'oxc-parser';
import { selectors } from './selectors.ts';
import type { PackageSettings, Pair } from './settings.ts';

const SETTINGS_ERROR =
  'package.json needs "swarupa-lint": { "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }] }';

const cwd = process.cwd();

const isPatterns = (value: unknown): value is Pair['scripts'] =>
  typeof value === 'string' ||
  (Array.isArray(value) &&
    value.every((item) => typeof item === 'string') &&
    value.some((item) => !item.startsWith('!')));

const isPair = (value: Partial<Pair> | null): value is Pair =>
  isPatterns(value?.scripts) && typeof value?.markup === 'string';

function readPairs(): Pair[] {
  const settings: Partial<PackageSettings> = JSON.parse(
    readFileSync(join(cwd, 'package.json'), 'utf8'),
  );
  const pairs = settings['swarupa-lint']?.selectors;
  if (Array.isArray(pairs) && pairs.length > 0 && pairs.every(isPair)) return pairs;
  throw new Error(SETTINGS_ERROR);
}

/** The scripts of a pair. Each pattern must find one, because a typing error would hide a problem. */
function findScripts({ scripts }: Pair): string[] {
  const patterns = [scripts].flat();
  const exclude = patterns.filter((item) => item.startsWith('!')).map((item) => item.slice(1));
  const files = patterns
    .filter((item) => !item.startsWith('!'))
    .flatMap((pattern) => {
      const found = globSync(pattern, { cwd, exclude: ['**/node_modules/**', ...exclude] });
      if (found.length === 0) throw new Error(`The pattern "${pattern}" finds no script`);
      return found;
    });
  return [...new Set(files)].sort();
}

/** The errors in one script, as `path:line: message`. */
function checkScript(file: string, markup: string): string[] {
  const filename = resolve(cwd, file);
  const code = readFileSync(filename, 'utf8');
  const problems: string[] = [];
  const add = (start: number, message: string) => {
    problems.push(`${file}:${code.slice(0, start).split('\n').length}: ${message}`);
  };
  const { program, errors } = parseSync(filename, code);
  for (const { message, labels } of errors) add(labels[0]?.start ?? 0, message);
  if (errors.length > 0) return problems;

  const context = {
    filename,
    cwd,
    options: [{ markup }],
    report: ({ node, message }: { node: { start: number }; message: string }) =>
      add(node.start, message),
  };
  new Visitor(selectors.create(context)).visit(program);
  return problems;
}

try {
  const checks = readPairs().flatMap((pair) =>
    findScripts(pair).map((file) => checkScript(file, pair.markup)),
  );
  const problems = checks.flat();
  if (problems.length > 0) throw new Error(problems.join('\n'));
  console.log(`✓ The selectors of ${checks.length} scripts are in the markup`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
