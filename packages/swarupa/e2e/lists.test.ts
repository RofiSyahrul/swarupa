import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

const row = (attributes: string, value: string) => `
<li ${attributes}>
  <input aria-label="Task" value="${value}"> <key-count></key-count> <button>Remove</button>
</li>`;

const listOf = (rowOf: typeof row) => `
<task-list>
  <button>Add</button>
  <ul>
    <template>${rowOf('', '')}</template>
    ${rowOf('data-key="a"', 'Apple')}
    ${rowOf('data-key="b"', 'Bread')}
    ${rowOf('data-key="c"', 'Coffee')}
  </ul>
</task-list>`;
const LIST = listOf(row);
const TEXTAREA_LIST = listOf((attributes, value) =>
  row(attributes, value).replace(/<input (.*) value="(.*)">/, '<textarea $1>$2</textarea>'),
);

/** The user moves a row up with Alt+ArrowUp in its field, and to the end with Alt+End. `key-count` counts the `keydown` events in its row. */
const defineList = () => {
  const { bindText, define, each, on, signal } = swarupa;
  define('key-count', ({ host }) => {
    const count = signal(0);
    bindText(host, () => count.value);
    on(host.parentElement as HTMLElement, 'keydown', () => {
      count.value++;
    });
  });
  define('task-list', ({ get }) => {
    const keys = signal(['a', 'b', 'c']);
    on(get(':scope > button'), 'click', () => {
      keys.value = [...keys.value, 'd'];
    });
    each(
      get('ul'),
      () => keys.value,
      (key) => key,
      (row, item) => {
        on(row.get('button'), 'click', () => {
          keys.value = keys.value.filter((key) => key !== item.value);
        });
        on(row.get('input, textarea'), 'keydown', (event) => {
          if (!event.altKey || !['ArrowUp', 'End'].includes(event.key)) return;
          event.preventDefault();
          const others = keys.value.filter((key) => key !== item.value);
          const isEnd = event.key === 'End';
          const place = isEnd ? others.length : Math.max(0, keys.value.indexOf(item.value) - 1);
          others.splice(place, 0, item.value);
          keys.value = others;
        });
      },
    );
  });
};

const valuesOf = (page: Page) =>
  page.getByRole('textbox').evaluateAll((fields) => {
    return fields.map((field) => (field as HTMLInputElement).value);
  });
const expectValues = (page: Page, values: string[]) =>
  expect.poll(() => valuesOf(page)).toEqual(values);

test('the user adds a row and removes a row', async ({ page, open }) => {
  await open(LIST);
  await page.evaluate(defineList);
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(4);

  // A component in a new row comes from the template, where it cannot start.
  await page.getByRole('textbox').last().selectText();
  await page.keyboard.type('dates');
  await expect(page.locator('key-count').last()).toHaveText('5');

  await page.getByRole('listitem').nth(1).getByRole('button', { name: 'Remove' }).click();
  await expectValues(page, ['Apple', 'Coffee', 'dates']);
});

test('a row from the server keeps the text that the user typed before the script', async ({
  page,
  open,
}) => {
  await open(LIST);
  await page.getByRole('textbox').nth(1).fill('Butter');
  await page.evaluate(defineList);
  await page.getByRole('button', { name: 'Add' }).click();
  await expectValues(page, ['Apple', 'Butter', 'Coffee', '']);
});

for (const [field, list] of [
  ['<input>', LIST],
  ['<textarea>', TEXTAREA_LIST],
] as const) {
  test(`a row that moves keeps the focus and the selection of its ${field}`, async ({
    browser,
    browserName,
    isOldBrowser,
    page,
    open,
  }) => {
    await open(list);
    const canMove = await page.evaluate(() => 'moveBefore' in Element.prototype);
    if (browserName !== 'webkit' && !isOldBrowser) expect(canMove).toBe(true);
    test.skip(!canMove, 'This browser does not have moveBefore()');
    test.skip(
      browserName === 'chromium' && Number.parseInt(browser.version(), 10) < 147,
      'Chromium 133 to 146 ignores the keys after moveBefore()',
    );

    await page.evaluate(defineList);
    const coffee = page.getByRole('textbox').last();
    await coffee.fill('Coffee');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Alt+ArrowUp');
    await expectValues(page, ['Apple', 'Coffee', 'Bread']);
    await expect(page.getByRole('textbox').nth(1)).toBeFocused();

    // The new text replaces the selection.
    await page.keyboard.type('in');
    await expectValues(page, ['Apple', 'Coffin', 'Bread']);
  });
}

/** The next tests also run without moveBefore(), as in an older browser. */
const removeMoveBefore = async (page: Page) => {
  const hasFunction = await page.evaluate(() => {
    Reflect.deleteProperty(Element.prototype, 'moveBefore');
    return 'moveBefore' in document.body;
  });
  expect(hasFunction).toBe(false);
};

for (const removed of [false, true]) {
  const browser = removed ? 'a browser without moveBefore()' : 'this browser';
  test(`rows that move get the correct sequence and keep their state in ${browser}`, async ({
    page,
    open,
  }) => {
    await open(LIST);
    if (removed) await removeMoveBefore(page);
    await page.evaluate(defineList);

    await page.getByRole('textbox').last().selectText();
    await page.keyboard.type('corn');
    await page.keyboard.press('Alt+ArrowUp');
    await expectValues(page, ['Apple', 'corn', 'Bread']);
    // The focus can be gone, so the user selects the field again.
    await page.getByRole('textbox').nth(1).focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expectValues(page, ['corn', 'Apple', 'Bread']);
    // 4 letters, and Alt and ArrowUp two times: the component in the row did not start again.
    await expect(page.locator('key-count').first()).toHaveText('8');
  });

  test(`the first row moves to the end alone, and keeps its element and state in ${browser}`, async ({
    page,
    open,
  }) => {
    await open(LIST);
    if (removed) await removeMoveBefore(page);
    await page.evaluate(defineList);
    const canMove = await page.evaluate(() => 'moveBefore' in Element.prototype);
    const list = await page.getByRole('list').elementHandle();
    const first = await page.getByRole('listitem').first().elementHandle();
    const moved = await list?.evaluateHandle((element) => {
      const nodes: Node[] = [];
      new MutationObserver((records) => {
        for (const { addedNodes } of records) nodes.push(...addedNodes);
      }).observe(element, { childList: true });
      return nodes;
    });

    await page.getByRole('textbox').first().selectText();
    await page.keyboard.type('fig');
    await page.keyboard.press('Alt+End');
    await expectValues(page, ['Bread', 'Coffee', 'fig']);

    const last = page.getByRole('listitem').last();
    // 3 letters, and Alt and End: the component in the row did not start again.
    await expect(last.locator('key-count')).toHaveText('5');
    if (canMove) await expect(last.getByRole('textbox')).toBeFocused();
    const isFirst = await moved?.evaluate((nodes, row) => nodes.map((node) => node === row), first);
    expect(isFirst, 'the first row is the only one that moved').toEqual([true]);
  });

  test(`each change of the sequence gives the correct rows in ${browser}`, async ({
    page,
    open,
  }) => {
    await open('<ul><template><li></li></template><li class="end"></li></ul>');
    if (removed) await removeMoveBefore(page);
    const { count, wrong } = await page.evaluate(() => {
      const { each, flush, signal } = swarupa;
      const sequencesOf = (keys: string): string[] => [
        '',
        ...[...keys].flatMap((key) => sequencesOf(keys.replace(key, '')).map((rest) => key + rest)),
      ];
      const list = document.querySelector('ul') as HTMLElement;
      const keys = signal('');
      each(
        list,
        () => [...keys.value],
        (key) => key,
        () => {},
      );
      const rows = () =>
        [...list.querySelectorAll('li')].map((row) => row.dataset.key ?? '-').join('');
      const sequences = sequencesOf('abcdex');
      const wrong = sequences.filter((after) => {
        keys.value = 'abcde';
        flush();
        keys.value = after;
        flush();
        return rows() !== `${after}-`;
      });
      return { count: sequences.length, wrong };
    });
    expect(wrong).toEqual([]);
    expect(count).toBe(1957);
  });
}
