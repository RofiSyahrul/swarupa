import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DEMOS } from './demos.ts';
import { OWN_PAGES } from './own-pages.ts';

const root = join(import.meta.dirname, '../../../..');

test('each function of a demo has an API page', () => {
  // The Worker renders two demos, so a wrong name does not stop the build.
  const titles = globSync('docs/site/api/*/*.md', { cwd: root }).map(
    (file) => /^# `(.+)`$/m.exec(readFileSync(join(root, file), 'utf8'))?.[1],
  );
  for (const { path, functions } of DEMOS) {
    for (const name of functions.flatMap(({ names }) => names)) {
      assert.ok(titles.includes(name), `${name} of ${path}`);
    }
  }
});

test('the documentation pages do not load the scripts of the demos and of the own pages', () => {
  const script = 'apps/docs/src/features/docs/running-example/running-example.client.ts';
  const [, names = ''] =
    /'!@examples\/\{(.+)\}\/\*'/.exec(readFileSync(join(root, script), 'utf8')) ?? [];
  assert.deepEqual(
    names.split(',').sort(),
    ['city-filter', ...[...DEMOS, ...OWN_PAGES].map(({ example }) => example)].sort(),
  );
});
