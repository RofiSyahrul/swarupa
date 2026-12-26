import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { CODE_STYLE } from './code-style.ts';

const processor = await createSatteriMarkdownProcessor({
  syntaxHighlight: 'shiki',
  shikiConfig: CODE_STYLE,
});
const TOKEN = /<span class="code-([a-z-]+)">([^<]*)<\/span>/g;
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&amp;': '&' };
const decode = (html: string) =>
  Object.entries(ENTITIES).reduce((text, [name, char]) => text.replaceAll(name, char), html);

const render = async (lang: string, code: string) =>
  (await processor.render(`\`\`\`${lang}\n${code}\n\`\`\``)).code;

/** Each word of the code with its role: "import: keyword". */
async function rolesOf(lang: string, code: string): Promise<string[]> {
  const html = await render(lang, code);
  return [...html.matchAll(TOKEN)].map(([, role, text = '']) => `${decode(text).trim()}: ${role}`);
}
async function expectRoles(lang: string, code: string, expected: string[]) {
  const roles = await rolesOf(lang, code);
  assert.deepEqual(
    expected.filter((role) => !roles.includes(role)),
    [],
    `The code has ${roles.join(' | ')}`,
  );
}

test('each word of TypeScript has its role', async () => {
  const code = `import { on } from 'swarupa'; // A note
interface Row { id: number }
const row: Row = { id: 25 };
const read = (host: Element) => host.dataset.key;
define('a-b', read);
export default typeof this.row === 'x' ? true : null;`;
  await expectRoles('ts', code, [
    'import: keyword',
    'on: variable',
    "'swarupa': string",
    '// A note: comment',
    'interface: keyword',
    'Row: type',
    'number: type',
    'const: keyword',
    'row: variable',
    'id: property',
    '25: number',
    'read: function',
    'host: parameter',
    'host: variable',
    'dataset: property',
    'define: function',
    'typeof: keyword',
    'this: keyword',
    '===: punctuation',
    'true: keyword',
    ';: punctuation',
  ]);
});

test('each word of HTML, CSS, JSON and a command has its role', async () => {
  await expectRoles('html', '<!-- Note --><a-b class="x">Text</a-b>', [
    '<!-- Note -->: comment',
    '<: punctuation',
    'a-b: tag',
    'class: property',
    '"x": string',
  ]);
  await expectRoles('css', 'a-b .x { color: red; width: 2rem }', [
    'a-b: keyword',
    'color: property',
    '2rem: number',
  ]);
  await expectRoles('json', '{ "a": [1, true, "x"] }', [
    '"a": property',
    '1: number',
    'true: keyword',
    '"x": string',
  ]);
  await expectRoles('sh', 'npm install vite', ['npm: function', 'vite: string']);
});

test('each word of Astro has its role, in its script and its markup', async () => {
  const code = `---
const { city = 1 } = Astro.props;
---
<ul class="x">{CITIES.map((name) => <li>{name}</li>)}</ul>`;
  await expectRoles('astro', code, [
    'const: keyword',
    'props: property',
    'ul: tag',
    'class: property',
    '"x": string',
    'map: function',
    'name: parameter',
    'li: tag',
  ]);
});

/** The brackets of the code with their color. */
const bracketsOf = async (lang: string, code: string) =>
  (await rolesOf(lang, code)).filter((role) => role.includes('bracket')).join(' ');

test('a bracket has the color of its depth, and the three colors repeat', async () => {
  assert.equal(
    await bracketsOf('ts', 'a([{ b: (c) }]);'),
    '(: bracket-first [: bracket-second {: bracket-third (: bracket-first ' +
      '): bracket-first }: bracket-third ]: bracket-second ): bracket-first',
  );
});

test('the brackets of a type have a color, and the operator "<" does not', async () => {
  assert.equal(
    await bracketsOf('ts', 'let a: Map<Set<b>>;'),
    '<: bracket-first <: bracket-second >: bracket-second >: bracket-first',
  );
  assert.equal(await bracketsOf('ts', 'x = a < b;'), '');
  assert.equal(
    await bracketsOf('astro', '---\nlet a: Set<b>;\n---\n<p x={c(d)} />'),
    '<: bracket-first >: bracket-first {: bracket-first (: bracket-second ): bracket-second }: bracket-first',
  );
});

test('a bracket without its partner is an error, but not in a text or a comment', async () => {
  assert.equal(
    await bracketsOf('ts', 'a([1);'),
    '(: bracket-first [: bracket-error ): bracket-first',
  );
  assert.equal(await bracketsOf('ts', "'(' + 1; // ("), '');
  assert.equal(await bracketsOf('astro', '<p>1) One</p>'), '');
});

test('the HTML has only classes, and no style', async () => {
  for (const lang of ['ts', 'html', 'css', 'astro', 'sh', 'js', 'json']) {
    const html = await render(lang, 'a (b) { "c": 1 }');
    assert.match(html, /^<pre data-language="[a-z]+"><code>/);
    assert.doesNotMatch(html, /style=/);
  }
});

test('a slow computer gets the same colors', async (t) => {
  const code = '---\nconst a = b(1);\n---\n<p x={c(d)}>{e.map((f) => <b>{f}</b>)}</p>';
  const expected = await render('astro', code);
  let time = 0;
  t.mock.method(Date, 'now', () => {
    time += 1000;
    return time;
  });
  assert.equal(await render('astro', code), expected);
});
