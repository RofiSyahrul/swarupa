import type { Page } from '@playwright/test';
import {
  counter,
  counterPart,
  dataList,
  defineCounter,
  defineLists,
  defineOrder,
  list,
  listContent,
  orderPart,
  row,
} from './components.ts';
import { expect, pageOf, TURBO, test } from './server.ts';

const press = (page: Page, name: string) => page.getByRole('button', { name }).click();
const follow = (page: Page, name: string) => page.getByRole('link', { name }).click();
const frame = (html: string) => `<turbo-frame id="part">${html}</turbo-frame>`;

const stream = (page: Page, action: string, target: string, html = '') =>
  page.evaluate(
    (message) => Turbo.renderStreamMessage(message),
    `<turbo-stream action="${action}" target="${target}"><template>${html}</template></turbo-stream>`,
  );

test('a new component in a frame starts, and the old one stops', async ({ page, visit }) => {
  await visit(TURBO, {
    '/': pageOf(frame(`<a href="/part">Load</a>${counter(1)}`)),
    '/part': pageOf(frame(counter(7))),
  });
  await page.evaluate(defineCounter);
  await follow(page, 'Load');
  const output = page.getByRole('status');
  await expect(output).toHaveText('7');
  await press(page, 'Count');
  await expect(output).toHaveText('8');
  expect(await page.evaluate(() => life)).toEqual(['start 1', 'stop 1', 'start 7']);
});

test('components start and stop with Turbo Streams', async ({ page, visit }) => {
  await visit(TURBO, { '/': pageOf(`<div id="part">${counter(1)}</div>`) });
  await page.evaluate(defineCounter);
  const outputs = page.getByRole('status');
  await stream(page, 'append', 'part', counter(2));
  await expect(outputs).toHaveText(['1', '2']);
  await stream(page, 'update', 'part', counter(3, 'id="old"'));
  await expect(outputs).toHaveText(['3']);
  await stream(page, 'replace', 'old', counter(4, 'id="new"'));
  await expect(outputs).toHaveText(['4']);
  await press(page, 'Count');
  await expect(outputs).toHaveText(['5']);
  await stream(page, 'remove', 'new');
  await expect(outputs).toHaveCount(0);
  expect(await page.evaluate(() => life)).toEqual([
    'start 1',
    'start 2',
    'stop 1',
    'stop 2',
    'start 3',
    'stop 3',
    'start 4',
    'stop 5',
  ]);
});

test('the listeners and bindings stay on the old content of a component', async ({
  page,
  visit,
}) => {
  const content = frame(`<a href="/part">Load</a>${counterPart(1)}`);
  await visit(TURBO, {
    '/': pageOf(`<my-counter>${content}</my-counter>`),
    '/part': pageOf(frame(counterPart(7))),
  });
  await page.evaluate(defineCounter);
  await follow(page, 'Load');
  const output = page.getByRole('status');
  await expect(output).toHaveText('7');
  await press(page, 'Count');
  await expect(output).toHaveText('7');
});

test('a component keeps its state when only a part inside it changes', async ({ page, visit }) => {
  const content = frame(`<a href="/part">Load</a>${orderPart('Add old')}`);
  await visit(TURBO, {
    '/': pageOf(`<my-order>${content}</my-order>`),
    '/part': pageOf(frame(orderPart('Add new'))),
  });
  await page.evaluate(defineOrder);
  const amount = page.getByRole('status');
  await press(page, 'Add old');
  await expect(amount).toHaveText('1');
  await follow(page, 'Load');
  await press(page, 'Add new');
  await expect(amount).toHaveText('2');
});

test('a list works after its component is replaced', async ({ page, visit }) => {
  await visit(TURBO, { '/': pageOf(`<div id="part">${list('Milk')}</div>`) });
  await page.evaluate(defineLists);
  const rows = page.locator('li span');
  await stream(page, 'update', 'part', list('Bread', 'Rice'));
  await expect(rows).toHaveText(['Bread', 'Rice']);
  await press(page, 'Add');
  await expect(rows).toHaveText(['Bread', 'Rice', 'Tea']);
});

test('a list removes a row that Turbo adds', async ({ page, visit }) => {
  await visit(TURBO, { '/': pageOf(list('Milk')) });
  await page.evaluate(defineLists);
  const rows = page.locator('li span');
  await stream(page, 'append', 'rows', row('Bread'));
  await expect(rows).toHaveText(['Milk', 'Bread']);
  await press(page, 'Add');
  await expect(rows).toHaveText(['Milk', 'Tea']);
});

test('a list is empty after its content is replaced and it changes', async ({ page, visit }) => {
  await visit(TURBO, { '/': pageOf(list('Milk')) });
  await page.evaluate(defineLists);
  const rows = page.locator('li span');
  await stream(page, 'update', 'rows', listContent('Bread'));
  await expect(rows).toHaveText(['Bread']);
  await press(page, 'Add');
  await expect(rows).toHaveCount(0);
});

test('components work after a visit, and after the Back button', async ({ page, visit }) => {
  await visit(TURBO, {
    '/': pageOf(`<a href="/two">Next</a>${counter(3)}`),
    '/two': pageOf(`<h1>Second page</h1>${counter(50)}`),
  });
  await page.evaluate(defineCounter);
  const output = page.getByRole('status');
  await press(page, 'Count');
  await expect(output).toHaveText('4');
  await follow(page, 'Next');
  await expect(output).toHaveText('50');
  await press(page, 'Count');
  await expect(output).toHaveText('51');
  await page.goBack();
  await expect(output).toHaveText('4');
  await press(page, 'Count');
  await expect(output).toHaveText('5');
  expect(await page.evaluate(() => life)).toEqual([
    'start 3',
    'stop 4',
    'start 50',
    'stop 51',
    'start 4',
  ]);
});

test('a component starts in the preview, and again in the new page', async ({ page, visit }) => {
  await visit(TURBO, {
    '/': pageOf(`<a href="/two">Next</a>${counter(3)}`),
    '/two': pageOf('<a href="/">First</a>'),
  });
  await page.evaluate(defineCounter);
  await press(page, 'Count');
  await follow(page, 'Next');
  // The server answers when the preview is on the page.
  let answer = () => {};
  const isReady = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route('**/', async (route) => {
    await isReady;
    await route.fallback();
  });
  await follow(page, 'First');
  const output = page.getByRole('status');
  await expect(output).toHaveText('4');
  await expect(page.locator('html')).toHaveAttribute('data-turbo-preview');
  answer();
  await expect(output).toHaveText('3');
  expect(await page.evaluate(() => life)).toEqual([
    'start 3',
    'stop 4',
    'start 4',
    'stop 4',
    'start 3',
  ]);
});

test('a permanent component starts again after a visit', async ({ page, visit }) => {
  const permanent = counter(3, 'id="stays" data-turbo-permanent');
  await visit(TURBO, {
    '/': pageOf(`<a href="/two">Next</a>${permanent}`),
    '/two': pageOf(`<h1>Second page</h1>${permanent}`),
  });
  await page.evaluate(defineCounter);
  await press(page, 'Count');
  await follow(page, 'Next');
  await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
  // The element stays, so its text has the last value.
  await expect(page.getByRole('status')).toHaveText('4');
  expect(await page.evaluate(() => life)).toEqual(['start 3', 'stop 4', 'start 4']);
});

test('a morph changes the page and not the signal, except in a permanent component', async ({
  page,
  visit,
}) => {
  const head = '<meta name="turbo-refresh-method" content="morph">';
  const html =
    counter(3, 'id="a"', 'aria-label="Morph"') +
    counter(3, 'id="b" data-turbo-permanent', 'aria-label="Permanent"');
  await visit(TURBO, { '/': pageOf(html, head) });
  await page.evaluate(defineCounter);
  const morphed = page.getByRole('status', { name: 'Morph' });
  const permanent = page.getByRole('status', { name: 'Permanent' });
  for (const id of ['#a', '#b']) await page.locator(`${id} button`).click();
  await expect(morphed).toHaveText('4');
  await page.evaluate(() => Turbo.visit(location.href, { action: 'replace' }));
  await expect(morphed).toHaveText('3');
  await expect(permanent).toHaveText('4');
  for (const id of ['#a', '#b']) await page.locator(`${id} button`).click();
  await expect(morphed).toHaveText('5');
  await expect(permanent).toHaveText('5');
  expect(await page.evaluate(() => life)).toEqual(['start 3', 'start 3']);
});

for (const [name, component, rowsAfterBack] of [
  ['its rows', list('Milk', 'Bread'), ['Milk', 'Tea']],
  ['JSON', dataList('Milk', 'Bread'), ['Milk', 'Bread', 'Tea']],
] as const) {
  test(`after the Back button, a filtered list that reads ${name} has ${rowsAfterBack.length - 1} of 2 rows`, async ({
    page,
    visit,
  }) => {
    await visit(TURBO, {
      '/': pageOf(`<a href="/two">Next</a>${component}`),
      '/two': pageOf('<h1>Second page</h1>'),
    });
    await page.evaluate(defineLists);
    const rows = page.locator('li span');
    await press(page, 'Filter');
    await expect(rows).toHaveText(['Milk']);
    await follow(page, 'Next');
    await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
    await page.goBack();
    await press(page, 'Add');
    await expect(rows).toHaveText(rowsAfterBack);
  });
}

test('an element that a setup adds comes two times after the Back button, if the setup does not remove it', async ({
  page,
  visit,
}) => {
  await visit(TURBO, {
    '/': pageOf('<a href="/two">Next</a><my-hint></my-hint><my-clean-hint></my-clean-hint>'),
    '/two': pageOf('<h1>Second page</h1>'),
  });
  await page.evaluate(() => {
    const addText = (host: HTMLElement) => {
      const hint = document.createElement('p');
      hint.textContent = 'Hint';
      host.append(hint);
      return hint;
    };
    swarupa.define('my-hint', ({ host }) => {
      addText(host);
    });
    swarupa.define('my-clean-hint', ({ host }) => {
      const hint = addText(host);
      swarupa.on(document, 'turbo:before-cache', () => hint.remove());
    });
  });
  await follow(page, 'Next');
  await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('my-hint p')).toHaveText(['Hint', 'Hint']);
  await expect(page.locator('my-clean-hint p')).toHaveText(['Hint']);
});

test('a file in the head defines its component one time, and an inline script does it at each visit', async ({
  page,
  visit,
}) => {
  const inline = `<script>
    try {
      swarupa.define('inline-note', ({ host }) => host.append('Inline started'));
    } catch {
      document.querySelector('h1').append(' with an error');
    }
  </script>`;
  const html = `<h1>Notes</h1><a href="/">First</a><file-note></file-note><inline-note></inline-note>${inline}`;
  await visit(TURBO, {
    '/': pageOf('<a href="/notes">Notes</a>'),
    // Without the cache, the second visit has no preview.
    '/notes': pageOf(
      html,
      '<meta name="turbo-cache-control" content="no-cache"><script type="module" src="/file-note.js"></script>',
    ),
    '/file-note.js': "swarupa.define('file-note', ({ host }) => host.append('File started'));",
  });
  await follow(page, 'Notes');
  await expect(page.getByText('File started')).toBeVisible();
  await expect(page.getByText('Inline started')).toBeVisible();
  await expect(page.getByRole('heading')).toHaveText('Notes');
  await follow(page, 'First');
  await follow(page, 'Notes');
  await expect(page.getByText('File started')).toBeVisible();
  await expect(page.getByRole('heading')).toHaveText('Notes with an error');
});
