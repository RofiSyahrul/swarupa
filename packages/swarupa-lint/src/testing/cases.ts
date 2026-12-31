/** Run the cases of one rule in ESLint, in Oxlint and with the command of this package. */
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { type Found, runCommand, runEslint, runOxlint } from './project.ts';

export interface FolderCase {
  /** The folder of the case in the project. */
  folder: string;
  name: string;
  /** The line and the message of each error. */
  errors: string[];
}

const COMMAND_LINE = /^(.+?):(\d+): (.+)$/;

function readCommand(root: string): Found[] {
  return runCommand(root)
    .stderr.split('\n')
    .flatMap((text) => {
      const [, file = '', line, message = ''] = COMMAND_LINE.exec(text) ?? [];
      return file ? [{ file, line: Number(line), message }] : [];
    });
}

/**
 * Each case has its own folder in one project, because a linter needs some time to start. The
 * settings of the command are in `package.json` of the project.
 */
export function testInLinters(
  title: string,
  root: string,
  rules: Record<string, unknown>,
  cases: FolderCase[],
) {
  const linters: Record<string, () => Found[] | Promise<Found[]>> = {
    ESLint: () => runEslint(root, rules),
    Oxlint: () => runOxlint(root, rules),
    'the command': () => readCommand(root),
  };
  for (const [linter, lint] of Object.entries(linters)) {
    let found: Found[] = [];
    before(async () => {
      found = await lint();
    });
    for (const { folder, name, errors } of cases) {
      test(`${title} in ${linter}: ${name}`, () => {
        const actual = found
          .filter(({ file }) => file.startsWith(`${folder}/`))
          .sort((a, b) => a.line - b.line)
          .map(({ line, message }) => `${line}: ${message}`);
        assert.deepEqual(actual, errors);
      });
    }
  }
}
