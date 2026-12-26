import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { hastPlugins, siteHref } from './markdown.ts';

const from = 'docs/site/start/getting-started.md';

test('a link to a page has the address of the page on the site', () => {
  assert.equal(siteHref(from, '../api/setup/define.md'), '/api/setup/define');
  assert.equal(siteHref(from, 'how-it-works.md#queue'), '/start/how-it-works#queue');
});

test('a link to another file of the repo goes to GitHub', () => {
  assert.equal(
    siteHref(from, '../../adr/0012-docs-in-markdown.md'),
    'https://github.com/RofiSyahrul/swarupa/blob/main/docs/adr/0012-docs-in-markdown.md',
  );
});

test('other links do not change', () => {
  for (const href of ['https://astro.build/a.md', '#install', '/cities', 'mailto:a@example.com']) {
    assert.equal(siteHref(from, href), href);
  }
});

test('a link to a folder of the repo opens the folder on GitHub', () => {
  const folder = 'https://github.com/RofiSyahrul/swarupa/tree/main/examples/save-button';
  assert.equal(siteHref(from, '../../../examples/save-button/'), folder);
});

const processor = await createSatteriMarkdownProcessor({ syntaxHighlight: false, hastPlugins });
const render = async (markdown: string) => {
  const fileURL = new URL(`file:///repo/${from}`);
  const { code } = await processor.render(markdown, { fileURL });
  return code.trim();
};

const link = '[Save & `go`](../../../examples/save-button/)';
const example = '<doc-example data-name="save-button">Save &amp; <code>go</code></doc-example>';

test('a link to an example in its own paragraph becomes the place of the example', async () => {
  assert.equal(await render(link), example);
  assert.equal(await render(link.replace('/)', ')')), example);
});

test('a link to an example with other text, or in a list, stays a link', async () => {
  for (const markdown of [`See ${link}`, `- ${link}\n\n- b`, `> ${link}`]) {
    const html = await render(markdown);
    assert.doesNotMatch(html, /doc-example/);
    assert.match(html, /href="https:\/\/github\.com\/[^"]+\/tree\/main\/examples\/save-button"/);
  }
});

test('a link to one file of an example stays a link', async () => {
  const html = await render('[Code](../../../examples/save-button/save-button.ts)');
  assert.match(html, /\/blob\/main\/examples\/save-button\/save-button\.ts"/);
});

test('a table is in an area that can scroll, and a keyboard can reach it', async () => {
  const html = await render('| A | B |\n|---|---|\n| 1 | 2 |');
  assert.match(html, /^<div class="table-scroll" tabindex="0"><table>[\s\S]*<\/table><\/div>$/);
});
