#!/usr/bin/env node
/**
 * Check the scripts that `swarupa-lint` in `package.json` names, with each rule that has a field.
 * Usage: swarupa-lint
 */
import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseSync, Visitor } from 'oxc-parser';
import { needsScope } from './needs-scope.ts';
import { selectors } from './selectors.ts';
import type { PackageSettings, Pair } from './settings.ts';
import type { Rule } from './types.ts';

const SETTINGS_ERROR =
  'package.json needs "swarupa-lint": { "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }], "needs-scope": "src/**/*.client.ts" }, or one of the two fields';

const cwd = process.cwd();

const isPatterns = (value: unknown): value is Pair['scripts'] => {
  const patterns: unknown[] = [value].flat();
  return (
    patterns.every((item) => typeof item === 'string' && item !== '') &&
    patterns.some((item) => !`${item}`.startsWith('!'))
  );
};

const isPair = (value: Partial<Pair> | null): value is Pair =>
  isPatterns(value?.scripts) && typeof value?.markup === 'string';

type Settings = Partial<PackageSettings['swarupa-lint']>;

function readSettings(): Settings {
  const { 'swarupa-lint': settings }: Partial<PackageSettings> = JSON.parse(
    readFileSync(join(cwd, 'package.json'), 'utf8'),
  );
  const { selectors: pairs, 'needs-scope': patterns } = settings ?? {};
  const isCorrect =
    (pairs !== undefined || patterns !== undefined) &&
    (pairs === undefined || (Array.isArray(pairs) && pairs.length > 0 && pairs.every(isPair))) &&
    (patterns === undefined || isPatterns(patterns));
  if (!isCorrect) throw new Error(SETTINGS_ERROR);
  return { selectors: pairs, 'needs-scope': patterns };
}

/** Each pattern must find a script, because a typing error would hide a problem. */
function findScripts(scripts: Pair['scripts']): string[] {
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
function checkScript(file: string, rule: Rule, options: unknown[]): string[] {
  const filename = resolve(cwd, file);
  const code = readFileSync(filename, 'utf8');
  const problems: { start: number; message: string }[] = [];
  const add = (start: number, message: string) => {
    problems.push({ start, message });
  };
  const inOrder = () =>
    problems
      .sort((a, b) => a.start - b.start)
      .map(
        ({ start, message }) => `${file}:${code.slice(0, start).split('\n').length}: ${message}`,
      );
  const { program, errors } = parseSync(filename, code);
  for (const { message, labels } of errors) add(labels[0]?.start ?? 0, message);
  if (errors.length > 0) return inOrder();

  const context = {
    filename,
    cwd,
    options,
    report: ({ node, message }: { node: { start: number }; message: string }) =>
      add(node.start, message),
  };
  new Visitor(rule.create(context)).visit(program);
  return inOrder();
}

try {
  const { selectors: pairs, 'needs-scope': patterns } = readSettings();
  const ofSelectors = pairs?.flatMap(({ scripts, markup }) =>
    findScripts(scripts).map((file) => checkScript(file, selectors, [{ markup }])),
  );
  const ofScopes =
    patterns && findScripts(patterns).map((file) => checkScript(file, needsScope, []));
  // Both rules report a syntax error.
  const problems = [...new Set([ofSelectors ?? [], ofScopes ?? []].flat(2))];
  if (problems.length > 0) throw new Error(problems.join('\n'));
  if (ofSelectors)
    console.log(`✓ The selectors of ${ofSelectors.length} scripts are in the markup`);
  if (ofScopes)
    console.log(`✓ The calls of ${ofScopes.length} scripts have the scope that they need`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
