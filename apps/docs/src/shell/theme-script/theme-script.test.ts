import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { minifyScript } from './theme-script.ts';

test('the script has no types, comments and line breaks', () => {
  const source =
    '// A comment\nconst double = (value: number) => value * 2;\nconsole.log(double(4));\n';
  const code = minifyScript('a.ts', source);
  assert.doesNotMatch(code, /comment|: number|\n./);
  assert.match(code, /console\.log/);
});

test('a script with a syntax error is an error in the build', () => {
  assert.throws(() => minifyScript('a.ts', 'const = 1;'), /a\.ts|const/);
});

test('the script of the theme is a classic script that is smaller than its source', () => {
  const source = readFileSync(join(import.meta.dirname, 'theme-script.client.ts'), 'utf8');
  const code = minifyScript('theme-script.client.ts', source);
  assert.ok(code.length < source.length / 2, `${code.length} bytes`);
  assert.doesNotThrow(() => new Function(code));
});
