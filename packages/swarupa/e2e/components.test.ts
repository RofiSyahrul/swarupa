import { expect, test } from './library.ts';

/** Each component counts the keys that the user presses, also when the focus is outside of it. */
const defineKeyCounter = () => {
  const { bindText, define, on, signal } = swarupa;
  define('key-counter', ({ get }) => {
    const count = signal(0);
    bindText(get('output'), () => count.value);
    on(document, 'keydown', () => {
      count.value++;
    });
  });
};

test('a component from the server starts, and the user can use it', async ({ page, open }) => {
  await open('<my-counter><button>Add</button> <output>5</output></my-counter>');
  await page.evaluate(() => {
    const { bindText, define, on, signal } = swarupa;
    define('my-counter', ({ get }) => {
      const count = signal(Number(get('output').textContent));
      bindText(get('output'), () => count.value);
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

test('components that come on the page in a mixed order start in document order', async ({
  page,
  open,
}) => {
  await open('<main></main>');
  const order = await page.evaluate(async () => {
    const ids: string[] = [];
    for (const tag of ['my-section', 'my-note']) {
      swarupa.define(tag, ({ host }) => ids.push(host.id));
    }
    const main = document.querySelector('main') as HTMLElement;
    const add = (position: InsertPosition, id: string) =>
      main.insertAdjacentHTML(
        position,
        `<my-section id="${id}"><p><my-note id="${id}.1"></my-note></p><my-note id="${id}.2"></my-note></my-section>`,
      );
    add('beforeend', 'c');
    add('afterbegin', 'b');
    add('beforeend', 'd');
    add('beforebegin', 'a');
    add('afterend', 'e');
    await Promise.resolve();
    return ids.join(' ');
  });
  expect(order).toBe('a a.1 a.2 b b.1 b.2 c c.1 c.2 d d.1 d.2 e e.1 e.2');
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
