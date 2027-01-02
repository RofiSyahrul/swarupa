import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

const input = (value: string) => `<input aria-label="Task" value="${value}">`;
const textarea = (value: string) => `<textarea aria-label="Task">${value}</textarea>`;

const rowOf = (field: string, attributes = '') => `
<li ${attributes}>
  ${field} <key-count></key-count> <button>Remove</button>
</li>`;

const listOf = (fieldOf: (value: string) => string) => `
<task-list>
  <button>Add</button>
  <ul>
    <template>${rowOf(fieldOf(''))}</template>
    ${rowOf(fieldOf('Apple'), 'data-key="a"')}
    ${rowOf(fieldOf('Bread'), 'data-key="b"')}
    ${rowOf(fieldOf('Coffee'), 'data-key="c"')}
  </ul>
</task-list>`;
const LIST = listOf(input);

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
  ['<textarea>', listOf(textarea)],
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

    await page.evaluate(defineList);
    const coffee = page.getByRole('textbox').last();
    await coffee.fill('Coffee');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Shift+ArrowLeft');
    await page.keyboard.press('Alt+ArrowUp');
    await expectValues(page, ['Apple', 'Coffee', 'Bread']);
    await expect(page.getByRole('textbox').nth(1)).toBeFocused();

    test.skip(
      browserName === 'chromium' && Number.parseInt(browser.version(), 10) < 147,
      'Chromium 133 to 146 loses the typed text after moveBefore()',
    );
    // The new text replaces the selection.
    await page.keyboard.type('in');
    await expectValues(page, ['Apple', 'Coffin', 'Bread']);
  });
}

/** A list of two rows. `swapRows()` changes their places, and the second row moves up. */
const defineSwap = () => {
  const { each, flush, signal } = swarupa;
  const root = document.querySelector('.shadow')?.shadowRoot ?? document;
  const keys = signal(['a', 'b']);
  each(
    root.querySelector('ul') as HTMLElement,
    () => keys.value,
    (key) => key,
    () => {},
  );
  Object.assign(globalThis, {
    swapRows: () => {
      keys.value = [...keys.value].reverse();
      flush();
    },
  });
};
const swapRows = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { swapRows(): void }).swapRows());
const listOfTwo = (field: string) => `
<ul>
  <template><li></li></template>
  <li data-key="a">First</li>
  <li data-key="b">${field}</li>
</ul>`;

test.describe('the focus after a move', () => {
  test.beforeEach(async ({ page }) => {
    const canMove = await page.evaluate(() => 'moveBefore' in Element.prototype);
    test.skip(!canMove, 'This browser does not have moveBefore()');
  });

  test('a row in a shadow root keeps the focus of its <textarea>', async ({ page, open }) => {
    await open(`
      <div class="shadow"><template shadowrootmode="open">${listOfTwo(textarea(''))}</template></div>`);
    await page.evaluate(defineSwap);
    await page.getByRole('textbox').focus();
    await swapRows(page);
    await expect(page.getByRole('listitem').first().getByRole('textbox')).toBeFocused();
  });

  test('the page does not scroll to the field of a row that moves', async ({
    browserName,
    page,
    open,
  }) => {
    test.skip(browserName === 'chromium', 'moveBefore() itself scrolls to the field in Chromium');
    const space = '<div style="height: 3000px"></div>';
    await open(`${space}${listOfTwo(textarea(''))}${space}`);
    await page.evaluate(defineSwap);
    await page.getByRole('textbox').focus();
    await page.evaluate(() => {
      scrollTo(0, 0);
    });
    await swapRows(page);
    await expect(page.getByRole('textbox')).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('an element that takes the focus during a move keeps it', async ({ page, open }) => {
    await open(listOfTwo(`${input('')}<takes-focus tabindex="0" role="button">x</takes-focus>`));
    await page.evaluate(defineSwap);
    await page.evaluate(() => {
      // biome-ignore lint/plugin: another library can make this element, without connectedMoveCallback().
      customElements.define(
        'takes-focus',
        // biome-ignore lint/plugin: as above.
        class extends HTMLElement {
          connectedCallback() {
            this.focus();
          }
        },
      );
    });
    await page.getByRole('textbox').focus();
    await swapRows(page);
    await expect(page.getByRole('button')).toBeFocused();
  });

  test('a row without the focus moves without a call of focus()', async ({ page, open }) => {
    await open(listOfTwo(input('')));
    await page.evaluate(defineSwap);
    const calls = await page.evaluateHandle(() => {
      const calls: Element[] = [];
      HTMLElement.prototype.focus = function () {
        calls.push(this);
      };
      return calls;
    });
    await swapRows(page);
    await expect(page.getByRole('listitem').first().getByRole('textbox')).toBeVisible();
    expect(await calls.evaluate((list) => list.length)).toBe(0);
  });
});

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
