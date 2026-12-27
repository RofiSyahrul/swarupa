import assert from 'node:assert/strict';
import { globSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { contrast, findOwnValues, readColors } from './rules.ts';

const GUIDE_ROW = /`--color-([a-z-]+)` \| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})`/g;
const HEX = /#[0-9a-f]{3,8}\b/gi;

const STYLES = /<style[^>]*>([\s\S]*?)<\/style>/g;

const root = join(import.meta.dirname, '..', '..');
const docs = join(root, 'docs');
const read = (path: string) => readFileSync(join(docs, path), 'utf8');
const tokens = readFileSync(join(root, 'design', 'tokens.css'), 'utf8');
const colors = readColors(tokens);

/** Each color with the backgrounds that it is on. */
const TEXT = {
  ink: ['paper', 'surface', 'tint'],
  muted: ['paper', 'surface'],
  accent: ['surface'],
  'accent-strong': ['paper', 'surface', 'tint'],
  'on-accent': ['accent', 'accent-strong'],
  error: ['paper', 'surface'],
  'code-keyword': ['surface'],
  'code-function': ['surface'],
  'code-type': ['surface'],
  'code-number': ['surface'],
  'code-parameter': ['surface'],
  'code-property': ['surface'],
  'code-bracket-first': ['surface'],
  'code-bracket-second': ['surface'],
  'code-bracket-third': ['surface'],
};
const EDGES = {
  ink: ['paper', 'surface', 'tint'],
  control: ['paper', 'surface', 'tint'],
  accent: ['paper', 'surface', 'tint'],
  theme: ['surface', 'tint'],
  error: ['paper', 'surface'],
};

function checkContrast(pairs: Record<string, string[]>, minimum: number) {
  for (const [name, backgrounds] of Object.entries(pairs)) {
    for (const background of backgrounds) {
      const front = colors.get(name);
      const back = colors.get(background);
      assert.ok(front && back, `${name} or ${background} is not in tokens.css`);
      for (const mode of ['light', 'dark'] as const) {
        const result = contrast(front[mode], back[mode]);
        assert.ok(
          result >= minimum,
          `${name} on ${background} has ${result.toFixed(2)}:1 in ${mode}, not ${minimum}:1`,
        );
      }
    }
  }
}

test('black on white has the largest contrast', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#ffffff', '#ffffff'), 1);
});

test('the contrast agrees with the known value of a gray', () => {
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
});

test('a value of its own is a color, a font name or a distance', () => {
  const css = `
    /* color: #fff; */
    a { color: #fff; font-family: 'Arial'; padding: 0 3px; gap: 1rem }
    b { background: rgb(0 0 0); margin-top: calc(var(--space-sm) + 1px) }`;
  assert.deepEqual(findOwnValues(css), [
    'color: #fff',
    "font-family: 'Arial'",
    'padding: 0 3px',
    'gap: 1rem',
    'background: rgb(0 0 0)',
    'margin-top: calc(var(--space-sm) + 1px)',
  ]);
});

test('named colors, color functions, fonts without quotes and all units are values of their own', () => {
  const css = `
    a { color: white; background: black; border: 1px solid red; outline-color: color-mix(in srgb, red, blue) }
    b { font-family: Arial, sans-serif; font: 600 1rem Arial; padding: 2vmin; gap: 1lh; margin: 3pt }`;
  assert.equal(findOwnValues(css).length, 9);
});

test('variables, zero and the sizes of boxes are correct', () => {
  const css = `
    a:hover { color: var(--color-ink); padding: 0 var(--space-sm); width: 24px }
    @media (max-width: 760px) { b { margin-inline: auto; margin-left: calc(var(--space-sm) * -1) } }
    c { border: 1px solid var(--color-line); background: none; color: inherit; border-color: transparent }
    d { font: 600 var(--text-sm) / 1.4 var(--font-text); box-shadow: inset 0 -3px var(--color-accent) }`;
  assert.deepEqual(findOwnValues(css), []);
});

test('each color variable has a light and a dark value that the checks can read', () => {
  assert.equal(colors.size, tokens.match(/^\s*--color-/gm)?.length);
});

test('each color is in a contrast check, except the lines that only decorate', () => {
  const checked = new Set([TEXT, EDGES].flatMap((pairs) => Object.entries(pairs).flat(2)));
  assert.deepEqual(
    [...colors.keys()].filter((name) => !checked.has(name)),
    ['line'],
  );
});

test('the text of the site has the contrast of WCAG 2.2 AA', () => {
  checkContrast(TEXT, 4.5);
});

test('the edges of the controls have the contrast of WCAG 2.2 AA', () => {
  checkContrast(EDGES, 3);
});

test('the CSS of the apps and the mockups takes its colors, fonts and distances from the variables', () => {
  const files = globSync(['apps/*/src/**/*.astro', 'docs/design/*.html'], { cwd: root });
  assert.ok(files.length > 0, 'the apps have no .astro files');
  for (const file of files) {
    for (const [, css = ''] of readFileSync(join(root, file), 'utf8').matchAll(STYLES)) {
      assert.deepEqual(findOwnValues(css), [], file);
    }
  }
});

test('the brand guide has the same colors as the CSS variables', () => {
  const rows = read('brand.md').matchAll(GUIDE_ROW);
  const guide = new Map(
    [...rows].map(([, name = '', light = '', dark = '']) => [name, { light, dark }]),
  );
  assert.ok(guide.size > 0, 'brand.md has no table of the colors');
  assert.deepEqual(guide, colors);
});

test('the logo files have only the colors of the CSS variables, black and white', () => {
  const known = new Set([...colors.values()].flatMap(({ light, dark }) => [light, dark]));
  const files = readdirSync(join(docs, 'brand')).filter((file) => file.endsWith('.svg'));
  assert.ok(files.length > 0, 'docs/brand has no SVG files');
  for (const file of files) {
    const allowed = file.endsWith('-black.svg') || file.endsWith('-white.svg');
    const other = (read(`brand/${file}`).match(HEX) ?? []).filter((color) => !known.has(color));
    assert.ok(allowed || other.length === 0, `${file} has ${other.join(', ')}`);
  }
});
