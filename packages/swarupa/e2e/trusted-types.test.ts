import { expect, test } from './library.ts';

/** The strictest form: the page also has no policy that makes trusted HTML. */
const HEADERS = {
  'content-security-policy': "require-trusted-types-for 'script'; trusted-types 'none'",
};

const ORDER = `<my-order>
  <script type="application/json" data-json="items">
    [{ "id": "a", "name": "Apple" }, { "id": "b", "name": "Bread" }]
  </script>
  <label>Name <input name="first"></label>
  <fieldset>
    <label><input type="radio" name="size" value="S"> Small</label>
    <label><input type="radio" name="size" value="L"> Large</label>
  </fieldset>
  <output></output>
  <ul>
    <li data-key="a">Old apple</li>
    <li data-key="old">Old row</li>
    <template><li></li></template>
  </ul>
  <button>Add</button>
</my-order>`;

test('components, bindings, lists and getJson work with Trusted Types', async ({
  browserName,
  isOldBrowser,
  open,
  page,
}) => {
  await open(ORDER, HEADERS);
  const isBlocked = await page.evaluate(() => {
    try {
      document.createElement('p').innerHTML = '<b>Text</b>';
      return false;
    } catch {
      return true;
    }
  });
  // The old Chromium has Trusted Types too.
  if (!isOldBrowser || browserName === 'chromium') expect(isBlocked).toBe(true);
  test.skip(!isBlocked, 'This browser does not have Trusted Types');

  await page.evaluate(() => {
    const { bindAttr, bindClass, bindGroup, bindInput, bindStyle, bindText } = swarupa;
    const { define, each, getJson, on, signal } = swarupa;
    define('my-order', ({ get, host }) => {
      const items = signal(getJson<{ id: string; name: string }[]>(host, 'items'));
      const name = signal('Nami');
      const size = signal('S');
      const output = get('output');
      bindInput(get('input[name=first]'), 'value', name);
      bindGroup(get('fieldset'), size);
      bindText(output, () => `${name.value}, ${size.value}, ${items.value.length}`);
      bindAttr(output, 'title', () => name.value);
      bindClass(output, 'large', () => size.value === 'L');
      bindStyle(output, '--count', () => items.value.length);
      each(
        get('ul'),
        () => items.value,
        (item) => item.id,
        (row, item) => bindText(row.host, () => item.value.name),
      );
      on(get('button'), 'click', () => {
        items.value = [{ id: 'c', name: 'Coffee' }, ...[...items.value].reverse()];
      });
    });
  });

  const output = page.getByRole('status');
  await expect(output).toHaveText('Nami, S, 2');
  await expect(page.getByRole('listitem')).toHaveText(['Apple', 'Bread']);

  await page.getByRole('textbox', { name: 'Name' }).fill('Zoro');
  await page.getByRole('radio', { name: 'Large' }).check();
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(output).toHaveText('Zoro, L, 3');
  await expect(output).toHaveAttribute('title', 'Zoro');
  await expect(output).toHaveClass('large');
  await expect(output).toHaveAttribute('style', /--count: ?3/);
  await expect(page.getByRole('listitem')).toHaveText(['Coffee', 'Bread', 'Apple']);
});
