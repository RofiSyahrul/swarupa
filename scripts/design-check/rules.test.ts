import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { contrast, findOwnValues, readColors } from './rules.ts';

const docs = join(import.meta.dirname, '..', '..', 'docs');
const read = (path: string) => readFileSync(join(docs, path), 'utf8');
const colors = readColors(read('design/tokens.css'));

/** Each color with the backgrounds that it is on. */
const TEXT = {
  ink: ['paper', 'surface', 'tint'],
  muted: ['paper', 'surface'],
  accent: ['surface'],
  'accent-strong': ['paper', 'surface', 'tint'],
  'on-accent': ['accent', 'accent-strong'],
  error: ['paper', 'surface'],
};
const EDGES = {
  ink: ['paper', 'surface', 'tint'],
  control: ['paper', 'surface', 'tint'],
  accent: ['paper', 'surface', 'tint'],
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

test('variables, zero and the sizes of boxes are correct', () => {
  const css = `
    a:hover { color: var(--color-ink); padding: 0 var(--space-sm); width: 24px }
    @media (max-width: 760px) { b { margin-inline: auto; margin-left: calc(var(--space-sm) * -1) } }`;
  assert.deepEqual(findOwnValues(css), []);
});

test('the text of the site has the contrast of WCAG 2.2 AA', () => {
  checkContrast(TEXT, 4.5);
});

test('the edges of the controls have the contrast of WCAG 2.2 AA', () => {
  checkContrast(EDGES, 3);
});

test('the CSS of the site takes its colors, fonts and distances from the variables', () => {
  assert.deepEqual(findOwnValues(read('design/site.css')), []);
});

test('the brand guide has the same colors as the CSS variables', () => {
  const rows = read('brand.md').matchAll(
    /`--color-([a-z-]+)` \| `(#[0-9a-f]{6})` \| `(#[0-9a-f]{6})`/g,
  );
  const guide = new Map(
    [...rows].map(([, name = '', light = '', dark = '']) => [name, { light, dark }]),
  );
  assert.ok(guide.size > 0, 'brand.md has no table of the colors');
  assert.deepEqual(guide, colors);
});
