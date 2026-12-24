import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from 'swarupa';
import { json, mount } from 'swarupa-testing';
import '../src/main.ts';

const html = `<info-panel>${json('size', { height: 120 })}<button>Details</button><output></output><p class="panel">The panel</p></info-panel>`;

test('mount starts the component', () => {
  const panel = mount(html);
  assert.equal(panel.querySelector('output').textContent, '0 px');
  assert.deepEqual(readJson(panel, 'size'), { height: 120 });
});

test('the setup file removed the component of the first test', () => {
  assert.equal(document.querySelectorAll('info-panel').length, 0);
});
