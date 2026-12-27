import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { CODE_STYLE } from '#lib/code-style.ts';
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

test('a link to the folder of a demo opens the demo', () => {
  assert.equal(siteHref(from, '../../../examples/planet-table/'), '/demos/table');
  assert.equal(siteHref(from, '../../../examples/planet-table/#content'), '/demos/table#content');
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

test('a link to recorded results in its own paragraph becomes the place of the charts', async () => {
  const results = '[Results](../../../benchmarks/results/signals.json)';
  assert.equal(await render(results), '<doc-results data-file="signals"></doc-results>');
  assert.match(await render(`See ${results}`), /\/blob\/main\/benchmarks\/results\/signals\.json"/);
});

const NPX = '```sh\nnpx a && npx b\n```';
const place = '<doc-command data-text="npx%20a%20%26%26%20npx%20b"></doc-command>';

test('a code block with a command of npm becomes the place of its tabs', async () => {
  assert.equal(await render(NPX), place);
  assert.match(
    await render(`1. Run it:\n\n   ${NPX.replaceAll('\n', '\n   ')}`),
    /<li>[\s\S]*<doc-command/,
  );
});

test('a command becomes the place of its tabs also after Shiki colored it', async () => {
  const colored = await createSatteriMarkdownProcessor({
    syntaxHighlight: 'shiki',
    shikiConfig: CODE_STYLE,
    hastPlugins,
  });
  assert.equal((await colored.render(NPX)).code.trim(), place);
  assert.match((await colored.render('```sh\nnode a.js\n```')).code, /^<pre [\s\S]*code-string/);
});

test('a command in a block without a language gets tabs too', async () => {
  assert.equal(await render(NPX.replace('sh', '')), place);
  assert.equal(await render(NPX.replace('sh', 'text')), place);
});

test('other code stays a code block', async () => {
  assert.match(await render('```sh\nnode a.js\n```'), /^<pre tabindex="0">/);
  assert.match(await render('```json\n{ "test": "npx a" }\n```'), /^<pre /);
});

test('a command that the site cannot change, or in a sentence, is an error with its file', async () => {
  await assert.rejects(render('```sh\nnpm run dev\n```'), /getting-started\.md.*"npm run dev"/);
  await assert.rejects(render('```bash\nyarn add a\n```'), /getting-started\.md.*"yarn add a"/);
  await assert.rejects(render('Run `npx a` now.'), /getting-started\.md.*"npx a".*code block/);
  await assert.rejects(render('Run `cd a && npm install b`.'), /code block/);
  assert.match(await render('Use `npm` for it.'), /<code>npm<\/code>/);
});

test('a table is in an area that can scroll, and a keyboard can reach it', async () => {
  const html = await render('| A | B |\n|---|---|\n| 1 | 2 |');
  assert.match(html, /^<div class="table-scroll" tabindex="0"><table>[\s\S]*<\/table><\/div>$/);
});
