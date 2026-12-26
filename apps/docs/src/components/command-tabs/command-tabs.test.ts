import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convertCommands, hasPackageManager } from './command-tabs.ts';

test('an install command has the words of each package manager', () => {
  assert.deepEqual(convertCommands('npm install swarupa'), {
    npm: 'npm install swarupa',
    pnpm: 'pnpm add swarupa',
    yarn: 'yarn add swarupa',
  });
  assert.deepEqual(convertCommands('npm install --save-dev eslint @a/b'), {
    npm: 'npm install --save-dev eslint @a/b',
    pnpm: 'pnpm add --save-dev eslint @a/b',
    yarn: 'yarn add --dev eslint @a/b',
  });
});

test('a run command has the words of each package manager, also in a line with two', () => {
  const { pnpm, yarn } = convertCommands('npx biome check && npx swarupa-lint');
  assert.equal(pnpm, 'pnpm exec biome check && pnpm exec swarupa-lint');
  assert.equal(yarn, 'yarn biome check && yarn swarupa-lint');
});

test('each line is a command', () => {
  const { pnpm } = convertCommands('npm install swarupa\nnpm install --save-dev vite');
  assert.equal(pnpm, 'pnpm add swarupa\npnpm add --save-dev vite');
});

test('a command that has no other form is an error with its text', () => {
  for (const command of [
    'npm install',
    'npm install --save-dev',
    'npm install --global swarupa',
    'npm install swarupa --save-dev',
    'npm run dev',
    'npx',
    'npx --yes vite',
    'npx vite@8 build',
    'npx create-astro',
    'pnpm add swarupa',
    'npx vite; npx b',
    'npm install a | cat',
    'node server.js && npx vite',
    '# Install it\nnpm install swarupa',
  ]) {
    assert.throws(() => convertCommands(command), /cannot change ".+" for pnpm and yarn/, command);
  }
});

test('only a text with a package manager needs tabs', () => {
  assert.ok(hasPackageManager('npx vite'));
  assert.ok(hasPackageManager('cd a && pnpm add b'));
  assert.ok(!hasPackageManager('node --import ./setup-tests.js --test'));
});
