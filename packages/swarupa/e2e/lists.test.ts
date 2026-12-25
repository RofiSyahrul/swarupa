import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

const row = (attributes: string, value: string) => `
<li ${attributes}>
  <input aria-label="Task" value="${value}"> <key-count></key-count> <button>Remove</button>
</li>`;

const LIST = `
<task-list>
  <button>Add</button>
  <ul>
    <template>${row('', '')}</template>
    ${row('data-key="a"', 'Apple')}
    ${row('data-key="b"', 'Bread')}
    ${row('data-key="c"', 'Coffee')}
  </ul>
</task-list>`;

/** The user moves a row up with Alt+ArrowUp in its field. `key-count` counts the `keydown` events in its row. */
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
        on(row.get('input'), 'keydown', (event) => {
          if (!event.altKey || event.key !== 'ArrowUp') return;
          event.preventDefault();
          const others = keys.value.filter((key) => key !== item.value);
          others.splice(Math.max(0, keys.value.indexOf(item.value) - 1), 0, item.value);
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

test('a row that moves keeps the focus and the selection', async ({ browserName, page, open }) => {
  await open(LIST);
  const canMove = await page.evaluate(() => 'moveBefore' in Element.prototype);
  if (browserName !== 'webkit') expect(canMove).toBe(true);
  test.skip(!canMove, 'This browser does not have moveBefore()');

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

for (const removed of [false, true]) {
  const browser = removed ? 'a browser without moveBefore()' : 'this browser';
  test(`rows that move get the correct sequence and keep their state in ${browser}`, async ({
    page,
    open,
  }) => {
    await open(LIST);
    if (removed) {
      const hasFunction = await page.evaluate(() => {
        Reflect.deleteProperty(Element.prototype, 'moveBefore');
        return 'moveBefore' in document.body;
      });
      expect(hasFunction).toBe(false);
    }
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
}
