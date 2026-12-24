import { expect, test } from './library.ts';

/** Each component counts the keys that the user presses, also when the focus is outside of it. */
const defineKeyCounter = () => {
  const { define, on, signal, text } = swarupa;
  define('key-counter', ({ get }) => {
    const count = signal(0);
    text(get('output'), () => count.value);
    on(document, 'keydown', () => {
      count.value++;
    });
  });
};

test('a component from the server starts, and the user can use it', async ({ page, open }) => {
  await open('<my-counter><button>Add</button> <output>5</output></my-counter>');
  await page.evaluate(() => {
    const { define, on, signal, text } = swarupa;
    define('my-counter', ({ get }) => {
      const count = signal(Number(get('output').textContent));
      text(get('output'), () => count.value);
      on(get('button'), 'click', () => {
        count.value++;
      });
    });
  });
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('status')).toHaveText('6');
});

test('a parent starts before its child, also when the script defines the child first', async ({
  page,
  open,
}) => {
  await open('<my-parent><my-child></my-child></my-parent><my-child></my-child>');
  const order = await page.evaluate(async () => {
    const names: string[] = [];
    for (const tag of ['my-child', 'my-parent']) {
      swarupa.define(tag, ({ host }) => names.push(host.localName));
    }
    await Promise.resolve();
    return names;
  });
  expect(order).toEqual(['my-parent', 'my-child', 'my-child']);
});

test('a component that comes later starts before the next paint', async ({ page, open }) => {
  await open('<main></main>');
  await page.evaluate(defineKeyCounter);
  const textAtPaint = await page.evaluate(() => {
    const main = document.querySelector('main') as HTMLElement;
    return new Promise((resolve) => {
      requestAnimationFrame(() => resolve(main.textContent));
      main.innerHTML = '<key-counter><output>not started</output></key-counter>';
    });
  });
  expect(textAtPaint).toBe('0');
  await page.keyboard.press('a');
  await expect(page.getByRole('status')).toHaveText('1');
});

test('a component stops when it leaves the page, and starts again when it returns', async ({
  page,
  open,
}) => {
  await open('<key-counter><output></output></key-counter>');
  await page.evaluate(defineKeyCounter);
  await page.keyboard.press('a');
  const output = page.getByRole('status');
  await expect(output).toHaveText('1');

  const counter = await page.locator('key-counter').elementHandle();
  await counter?.evaluate((element) => element.remove());
  await page.keyboard.press('b');
  expect(await counter?.evaluate((element) => element.textContent)).toBe('1');

  await counter?.evaluate((element) => document.body.append(element));
  await expect(output).toHaveText('0');
  await page.keyboard.press('c');
  await expect(output).toHaveText('1');
});
