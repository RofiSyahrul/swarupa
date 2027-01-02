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
  rowWithoutKey,
} from './components.ts';
import { expect, HTMX, pageOf, test } from './server.ts';

const load = (attributes: string) => `<button hx-get="/part" ${attributes}>Load</button>`;
const press = (page: Page, name: string) => page.getByRole('button', { name }).click();

/** htmx writes the attributes of the server before this event. */
const waitForSettle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        for (const type of ['htmx:afterSettle', 'htmx:after:settle']) {
          document.addEventListener(type, () => resolve(), { once: true });
        }
      }),
  );

for (const [version, file] of Object.entries(HTMX)) {
  test.describe(version, () => {
    test('a new component starts, and the component that it replaces stops', async ({
      page,
      visit,
    }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#part"')}<div id="part">${counter(1)}</div>`),
        '/part': counter(7),
      });
      await page.evaluate(defineCounter);
      await press(page, 'Load');
      const output = page.getByRole('status');
      await expect(output).toHaveText('7');
      await press(page, 'Count');
      await expect(output).toHaveText('8');
      expect(await page.evaluate(() => life)).toEqual(['start 1', 'stop 1', 'start 7']);
    });

    test('a component that goes away stops', async ({ page, visit }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#old" hx-swap="delete"')}${counter(1, 'id="old"')}`),
        '/part': '<p>Deleted</p>',
      });
      await page.evaluate(defineCounter);
      await press(page, 'Load');
      await expect(page.getByRole('status')).toHaveCount(0);
      expect(await page.evaluate(() => life)).toEqual(['start 1', 'stop 1']);
    });

    test('the listeners and bindings stay on the old content of a component', async ({
      page,
      visit,
    }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#part"')}${counter(1, 'id="part"')}`),
        '/part': counterPart(7),
      });
      await page.evaluate(defineCounter);
      await press(page, 'Load');
      const output = page.getByRole('status');
      await expect(output).toHaveText('7');
      await press(page, 'Count');
      await expect(output).toHaveText('7');
      expect(await page.evaluate(() => life)).toEqual(['start 1']);
    });

    test('a component keeps its state when only a part inside it changes', async ({
      page,
      visit,
    }) => {
      const part = `<div id="part">${orderPart('Add old')}</div>`;
      await visit(file, {
        '/': pageOf(`<my-order>${load('hx-target="#part"')}${part}</my-order>`),
        '/part': orderPart('Add new'),
      });
      await page.evaluate(defineOrder);
      const amount = page.getByRole('status');
      await press(page, 'Add old');
      await expect(amount).toHaveText('1');
      await press(page, 'Load');
      await press(page, 'Add new');
      await expect(amount).toHaveText('2');
    });

    test('a list works after its component is replaced', async ({ page, visit }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#part"')}<div id="part">${list('Milk')}</div>`),
        '/part': list('Bread', 'Rice'),
      });
      await page.evaluate(defineLists);
      const rows = page.locator('li span');
      await press(page, 'Add');
      await expect(rows).toHaveText(['Milk', 'Tea']);
      await press(page, 'Load');
      await expect(rows).toHaveText(['Bread', 'Rice']);
      await press(page, 'Add');
      await expect(rows).toHaveText(['Bread', 'Rice', 'Tea']);
    });

    test('a list removes a row that htmx adds, except without a key', async ({ page, visit }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#rows" hx-swap="beforeend"')}${list('Milk')}`),
        '/part': row('Bread') + rowWithoutKey('Salt'),
      });
      await page.evaluate(defineLists);
      const rows = page.locator('li span');
      await press(page, 'Load');
      await expect(rows).toHaveText(['Milk', 'Bread', 'Salt']);
      await press(page, 'Add');
      await expect(rows).toHaveText(['Milk', 'Tea', 'Salt']);
    });

    test('a list loses its rows with a key after its content is replaced and it changes', async ({
      page,
      visit,
    }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#rows"')}${list('Milk')}`),
        '/part': listContent('Bread') + rowWithoutKey('Salt'),
      });
      await page.evaluate(defineLists);
      const rows = page.locator('li span');
      await press(page, 'Load');
      await expect(rows).toHaveText(['Bread', 'Salt']);
      await press(page, 'Add');
      await expect(rows).toHaveText(['Salt']);
    });

    test('the attributes of a new row work only with htmx.process() in its setup', async ({
      page,
      visit,
    }) => {
      const component = `${list('Milk')}${dataList('Bread')}`;
      await visit(file, { '/': pageOf(`${component}<p id="part">Nothing</p>`), '/part': 'Opened' });
      await page.evaluate(defineLists);
      const requests: string[] = [];
      page.on('request', (request) => requests.push(request.url()));
      await page.locator('my-list button.add').click();
      await page.locator('my-list').getByText('Open').click();
      // A request of the row would start before this one.
      await page.evaluate(() => fetch('/part'));
      expect(requests).toHaveLength(1);
      await page.locator('my-data-list button.add').click();
      await page.locator('my-data-list').getByText('Open').click();
      await expect(page.locator('#part')).toHaveText('Opened');
    });

    test('htmx writes over the bound attributes of an element with the same id', async ({
      page,
      visit,
    }) => {
      const withId = (value: number) => counter(value, 'id="part"', 'id="count"');
      const swap = 'hx-target="#part" hx-swap="outerHTML"';
      await visit(file, {
        '/': pageOf(
          `${load(swap)}<button hx-get="/part" hx-target="#part" hx-swap="outerHTML settle:0">Load now</button>
          ${withId(1)}`,
        ),
        '/part': withId(7),
      });
      await page.evaluate(defineCounter);
      const output = page.getByRole('status');
      const settled = waitForSettle(page);
      await page.getByRole('button', { name: 'Load', exact: true }).click();
      await settled;
      await expect(output).toHaveText('7');
      await expect(output).not.toHaveClass('high');
      await expect(output).toHaveCSS('opacity', '1');
      // htmx 2 changes only the class, the style and the size.
      if (version === 'htmx 2') await expect(output).toHaveAttribute('title', 'Value 7');
      else await expect(output).not.toHaveAttribute('title');

      const settledNow = waitForSettle(page);
      await press(page, 'Load now');
      await settledNow;
      await expect(output).toHaveClass('high');
      await expect(output).toHaveCSS('opacity', '0.5');
      await expect(output).toHaveAttribute('title', 'Value 7');
    });

    for (const [name, attributes, next] of [
      ['without the id', 'id="count"', ''],
      ['with the correct class from the server', 'id="count"', 'id="count" class="high"'],
    ] as const) {
      test(`a bound class is correct ${name}`, async ({ page, visit }) => {
        await visit(file, {
          '/': pageOf(
            load('hx-target="#part" hx-swap="outerHTML"') + counter(1, 'id="part"', attributes),
          ),
          '/part': counter(7, 'id="part"', next),
        });
        await page.evaluate(defineCounter);
        const settled = waitForSettle(page);
        await press(page, 'Load');
        await settled;
        await expect(page.getByRole('status')).toHaveText('7');
        await expect(page.getByRole('status')).toHaveClass('high');
      });
    }

    test('a component works after the Back button', async ({ page, visit }) => {
      const link = '<button hx-get="/two" hx-target="main" hx-push-url="true">Next</button>';
      const answers = { '/': pageOf(link + counter(3)), '/two': '<h1>Second page</h1>' };
      await visit(file, answers);
      await page.evaluate(defineCounter);
      const output = page.getByRole('status');
      await press(page, 'Count');
      await expect(output).toHaveText('4');
      await press(page, 'Next');
      await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
      await page.goBack();
      // htmx 2 saved the page. htmx 4 asks the server again.
      const value = version === 'htmx 2' ? 4 : 3;
      await expect(output).toHaveText(`${value}`);
      await press(page, 'Count');
      await expect(output).toHaveText(`${value + 1}`);
    });

    test('an inline script defines its component again each time it comes', async ({
      page,
      visit,
    }) => {
      await visit(file, {
        '/': pageOf(`${load('hx-target="#part"')}<div id="part"></div><output></output>`),
        '/part': `<script>
          try {
            swarupa.define('inline-note', () => {});
            document.querySelector('output').append('First. ');
          } catch {
            document.querySelector('output').append('Error.');
          }
        </script>`,
      });
      const output = page.getByRole('status');
      await press(page, 'Load');
      await expect(output).toHaveText('First.');
      await press(page, 'Load');
      await expect(output).toHaveText('First. Error.');
    });
  });
}

for (const swap of ['innerMorph', 'outerMorph']) {
  test(`${swap} of htmx 4 changes the page and not the signal, except with hx-morph-skip`, async ({
    page,
    visit,
  }) => {
    const part = (value: number) =>
      counter(value, 'id="a"', 'aria-label="Morph"') +
      counter(value, 'id="b" hx-morph-skip', 'aria-label="Skip"');
    await visit(HTMX['htmx 4'], {
      '/': pageOf(`${load(`hx-target="#part" hx-swap="${swap}"`)}<div id="part">${part(1)}</div>`),
      '/part': swap === 'innerMorph' ? part(7) : `<div id="part">${part(7)}</div>`,
    });
    await page.evaluate(defineCounter);
    const morphed = page.getByRole('status', { name: 'Morph' });
    const skipped = page.getByRole('status', { name: 'Skip' });
    await press(page, 'Load');
    await expect(morphed).toHaveText('7');
    await expect(skipped).toHaveText('1');
    await page.locator('#a button').click();
    await page.locator('#b button').click();
    await expect(morphed).toHaveText('2');
    await expect(skipped).toHaveText('2');
  });
}

test('htmx 2 saves a page without the typed text and the filtered rows', async ({
  page,
  visit,
}) => {
  const link = '<button hx-get="/two" hx-target="main" hx-push-url="true">Next</button>';
  await visit(HTMX['htmx 2'], {
    '/': pageOf(
      `${link}<label>Name <input></label>${list('Milk', 'Bread')}${dataList('Milk', 'Bread')}`,
    ),
    '/two': '<h1>Second page</h1>',
  });
  await page.evaluate(defineLists);
  const name = page.getByRole('textbox', { name: 'Name' });
  await name.fill('Typed');
  for (const button of await page.getByRole('button', { name: 'Filter' }).all()) {
    await button.click();
  }
  await expect(page.locator('li span')).toHaveText(['Milk', 'Milk']);
  await press(page, 'Next');
  await expect(page.getByRole('heading', { name: 'Second page' })).toBeVisible();
  await page.goBack();
  await expect(name).toHaveValue('');
  await expect(page.locator('my-list li span')).toHaveText(['Milk']);
  await expect(page.locator('my-data-list li span')).toHaveText(['Milk', 'Bread']);
});
