import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkImages } from './rules.ts';

const LOCKFILE = `importers:

  .:
    devDependencies:
      '@playwright/test':
        specifier: ^1.66.1
        version: 1.66.1
      '@types/node':
        specifier: ^26.6.12
        version: 26.6.12
`;
const workflow = (tag: string) =>
  `jobs:\n  test:\n    container:\n      image: mcr.microsoft.com/playwright:${tag}\n`;

test('the image has the version of `@playwright/test`', () => {
  assert.deepEqual(
    checkImages(new Map([['check.yml', workflow('v1.66.1-resolute')]]), LOCKFILE),
    [],
  );
});

test('an image with a different version is a problem, with its file and line', () => {
  const workflows = new Map([
    ['check.yml', workflow('v1.66.1-resolute')],
    ['old.yml', workflow('v1.66.0-resolute')],
    ['longer.yml', workflow('v1.66.10-resolute')],
    ['latest.yml', workflow('latest')],
  ]);
  const message = 'the image of Playwright must have the version 1.66.1, as in pnpm-lock.yaml';
  assert.deepEqual(checkImages(workflows, LOCKFILE), [
    { file: 'old.yml:4', message },
    { file: 'longer.yml:4', message },
    { file: 'latest.yml:4', message },
  ]);
});

test('the rule fails if it finds no image or no version', () => {
  assert.throws(() => checkImages(new Map([['check.yml', 'jobs:\n']]), LOCKFILE), /no workflow/);
  assert.throws(() => checkImages(new Map([['check.yml', workflow('v1.66.1')]]), ''), /lockfile/);
});
