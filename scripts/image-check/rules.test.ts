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
const OLD_LOCKFILE = LOCKFILE.replaceAll('1.66.1', '1.45.3');
const workflow = (tag: string) =>
  `jobs:\n  test:\n    container:\n      image: mcr.microsoft.com/playwright:${tag}\n`;

test('an image has the version of `@playwright/test`, or of the old browsers', () => {
  const workflows = new Map([
    ['check.yml', workflow('v1.66.1-resolute')],
    ['old-browsers.yml', workflow('v1.45.3-jammy')],
  ]);
  assert.deepEqual(checkImages(workflows, [LOCKFILE, OLD_LOCKFILE]), []);
});

test('each version needs an image', () => {
  const workflows = new Map([['check.yml', workflow('v1.66.1-resolute')]]);
  assert.throws(() => checkImages(workflows, [LOCKFILE, OLD_LOCKFILE]), /no workflow .* 1\.45\.3/);
});

test('an image with a different version is a problem, with its file and line', () => {
  const workflows = new Map([
    ['check.yml', workflow('v1.66.1-resolute')],
    ['old-browsers.yml', workflow('v1.45.3-jammy')],
    ['old.yml', workflow('v1.66.0-resolute')],
    ['longer.yml', workflow('v1.66.10-resolute')],
    ['latest.yml', workflow('latest')],
    ['no-v.yml', workflow('1.66.1-resolute')],
  ]);
  const message = 'the image of Playwright must have a version of the lockfiles: 1.66.1 or 1.45.3';
  assert.deepEqual(checkImages(workflows, [LOCKFILE, OLD_LOCKFILE]), [
    { file: 'old.yml:4', message },
    { file: 'longer.yml:4', message },
    { file: 'latest.yml:4', message },
    { file: 'no-v.yml:4', message },
  ]);
});

test('the rule fails if it finds no image or no version', () => {
  assert.throws(() => checkImages(new Map([['check.yml', 'jobs:\n']]), [LOCKFILE]), /no workflow/);
  assert.throws(() => checkImages(new Map([['check.yml', workflow('v1.66.1')]]), ['']), /lockfile/);
});
