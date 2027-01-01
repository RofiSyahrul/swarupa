import assert from 'node:assert/strict';
import { test } from 'node:test';
import { llmsFullTxt, llmsTxt } from './llms.ts';

const site = new URL('https://swarupa.example');
const page = (id: string, title: string) => ({
  path: `/${id}`,
  folder: id.slice(0, id.lastIndexOf('/')),
  title,
  description: `About ${title}.`,
});
const pages = [
  page('start/first', 'First'),
  page('guide/lists', 'Lists'),
  page('api/shared-values/share', 'share()'),
];

test('llms.txt has the name, a summary and the pages in the groups of the menu', () => {
  const [name, summary, ...others] = llmsTxt(pages, site).trimEnd().split('\n\n');
  assert.equal(name, '# Swarupa');
  assert.match(
    summary ?? '',
    /^> Tiny custom elements with signals, for HTML from any server\. Swarupa adds /,
  );
  assert.match(others.join('\n'), /\(https:\/\/swarupa\.example\/llms-full\.txt\)/);
  assert.deepEqual(others.slice(others.indexOf('## Guide: Start')), [
    '## Guide: Start',
    '- [First](https://swarupa.example/start/first.md): About First.',
    '## Guide',
    '- [Lists](https://swarupa.example/guide/lists.md): About Lists.',
    '## API: Shared values',
    '- [share()](https://swarupa.example/api/shared-values/share.md): About share().',
  ]);
});

test('llms-full.txt has the Markdown of each page below its address', () => {
  const text = llmsFullTxt(
    [
      { path: '/start/first', markdown: '# First\n\nOne.\n' },
      { path: '/guide/lists', markdown: '# Lists\n\nTwo.\n' },
    ],
    site,
  );
  assert.ok(text.startsWith('# Swarupa\n\n> Tiny custom elements '));
  assert.ok(
    text.endsWith(
      [
        '\n\n---',
        'Page: https://swarupa.example/start/first',
        '# First',
        'One.',
        '---',
        'Page: https://swarupa.example/guide/lists',
        '# Lists',
        'Two.\n',
      ].join('\n\n'),
    ),
  );
});
