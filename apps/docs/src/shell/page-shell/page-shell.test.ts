import assert from 'node:assert/strict';
import { test } from 'node:test';
import { metaOf } from './page-shell.ts';

const site = new URL('https://swarupa.example');

test('a page has its full address, and the address of its own image', () => {
  const meta = metaOf({ title: 'Events', path: '/guide/events', site });
  assert.equal(meta.title, 'Events | Swarupa');
  assert.equal(meta.url, 'https://swarupa.example/guide/events');
  assert.equal(meta.image, 'https://swarupa.example/social/guide/events.png');
});

test('the landing page has the image "index", and its title has the name only one time', () => {
  const meta = metaOf({ title: 'Swarupa: a tiny UI framework', path: '/', site });
  assert.equal(meta.title, 'Swarupa: a tiny UI framework');
  assert.equal(meta.url, 'https://swarupa.example/');
  assert.equal(meta.image, 'https://swarupa.example/social/index.png');
});
