import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headersFile, responseHeaders } from './headers.ts';

const site = 'https://site.example';

test('the live site has the security headers, and permits search engines', () => {
  assert.deepEqual(responseHeaders({ isPreview: false }), {
    'Content-Security-Policy':
      "default-src 'self'; object-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self' https://github.com; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Strict-Transport-Security': 'max-age=31536000',
  });
});

test('a preview also has "noindex"', () => {
  const { 'X-Robots-Tag': robots, ...others } = responseHeaders({ isPreview: true });
  assert.equal(robots, 'noindex');
  assert.deepEqual(others, responseHeaders({ isPreview: false }));
});

test('the file for Cloudflare has the headers of all files, and of the text files', () => {
  const [all = '', ...others] = headersFile({ site, isPreview: true }).split('\n\n');
  const [path, ...lines] = all.split('\n');
  assert.equal(path, '/*');
  assert.equal(lines.length, 5);
  assert.equal(lines.at(-1), '  X-Robots-Tag: noindex');
  assert.deepEqual(others, [
    '/*.md\n  Content-Type: text/markdown; charset=utf-8\n  Link: <https://site.example/:splat>; rel="canonical"',
    '/*.txt\n  Content-Type: text/plain; charset=utf-8\n',
  ]);
});
