import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentSection } from './page-menu.shared.ts';

/** Three headings on the screen. The reading line is at 100 pixels. */
const find = (tops: number[], options: { isAtEnd?: boolean; selected?: number } = {}) =>
  currentSection({ tops, line: 100, isAtEnd: false, selected: -1, ...options });

test('the current section is the last one with its heading above the reading line', () => {
  assert.equal(find([-500, 100, 600]), 1);
  assert.equal(find([-900, -300, 101]), 1);
});

test('the text before the first heading is in no section', () => {
  assert.equal(find([101, 400, 600]), -1);
});

test('at the end of the page, the last section is the current one', () => {
  assert.equal(find([-500, 200, 600], { isAtEnd: true }), 2);
});

test('at the end of the page, a section that the reader selected comes before the last one', () => {
  assert.equal(find([-500, 200, 600], { isAtEnd: true, selected: 1 }), 1);
  // The reader scrolled on after the selection.
  assert.equal(find([-500, 200, 600], { isAtEnd: true, selected: 0 }), 2);
});
