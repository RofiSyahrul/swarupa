import { expect, test } from './library.ts';

/** `<name-form>` binds its input to a signal, and its output shows the signal. */
const defineNameForm = () => {
  const { bind, define, signal, text } = swarupa;
  define('name-form', ({ get }) => {
    const input = get('input.name');
    const name = signal(input.value);
    bind(input, 'value', name);
    text(get('output'), () => name.value);
  });
};

const NAME_FORM = `<name-form>
  <form>
    <label>Name <input class="name" value="Ada"></label>
    <output></output>
    <button type="reset">Reset</button>
  </form>
</name-form>`;

test('the cursor stays when the user types in the middle of a text', async ({ page, open }) => {
  await open(NAME_FORM);
  await page.evaluate(defineNameForm);
  const input = page.getByRole('textbox', { name: 'Name' });
  await input.focus();
  await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(0, 0));
  await page.keyboard.type('Dr ');
  await expect(input).toHaveValue('Dr Ada');
  await expect(page.getByRole('status')).toHaveText('Dr Ada');
});

test('the cursor stays when a setter changes the value, and the input shows it at the end', async ({
  page,
  open,
}) => {
  await open('<label>Code <input value="AD"></label> <output></output>');
  await page.evaluate(() => {
    const { bind, signal, text } = swarupa;
    const code = signal('AD');
    const upper = {
      get value() {
        return code.value;
      },
      set value(next) {
        code.value = next.toUpperCase();
      },
    };
    bind(document.querySelector('input') as HTMLInputElement, 'value', upper);
    text(document.querySelector('output') as HTMLOutputElement, () => code.value);
  });
  const input = page.getByRole('textbox', { name: 'Code' });
  await input.focus();
  await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(0, 0));
  await page.keyboard.type('xyz');
  await expect(input).toHaveValue('xyzAD');
  await expect(page.getByRole('status')).toHaveText('XYZAD');
  await input.blur();
  await expect(input).toHaveValue('XYZAD');
});

test('a form reset updates the signal', async ({ page, open }) => {
  await open(NAME_FORM);
  await page.evaluate(defineNameForm);
  const output = page.getByRole('status');
  await page.getByRole('textbox', { name: 'Name' }).fill('Grace');
  await expect(output).toHaveText('Grace');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(output).toHaveText('Ada');
});

test('a canceled reset does not change the signal', async ({ page, open }) => {
  await open(`<form>
    <label>Size <input type="range" max="100"></label>
    <button type="reset">Reset</button>
  </form>`);
  const result = await page.evaluate(async () => {
    const { bind, signal } = swarupa;
    // The browser changes 500 to 100. A read of the input would thus change the signal.
    const size = signal(500);
    const form = document.querySelector('form') as HTMLFormElement;
    bind(document.querySelector('input') as HTMLInputElement, 'valueAsNumber', size);
    form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 50));
    const canceled = size.value;
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 50));
    return [canceled, size.value];
  });
  expect(result).toEqual([500, 50]);
});

test('a canceled reset does not hide a reset directly before it', async ({ page, open }) => {
  await open(NAME_FORM);
  await page.evaluate(defineNameForm);
  const output = page.getByRole('status');
  await page.getByRole('textbox', { name: 'Name' }).fill('Grace');
  await expect(output).toHaveText('Grace');
  await page.evaluate(() => {
    const form = document.querySelector('form') as HTMLFormElement;
    form.reset();
    form.addEventListener('reset', (event) => event.preventDefault());
    form.reset();
  });
  await expect(output).toHaveText('Ada');
});

test('a reset works after the component moved to another form', async ({ page, open }) => {
  await open(`<form id="first"><name-field><input aria-label="Name" value="Ada"></name-field></form>
    <form id="second"><button type="reset">Reset</button></form> <output></output>`);
  await page.evaluate(async () => {
    const { bind, define, signal, text } = swarupa;
    const setups: string[] = [];
    define('name-field', ({ get }) => {
      setups.push('setup');
      const name = signal('Grace');
      bind(get('input'), 'value', name);
      text(document.querySelector('output') as HTMLOutputElement, () => name.value);
    });
    await Promise.resolve();
    document.querySelector('#second')?.append(document.querySelector('name-field') as Node);
    await Promise.resolve();
    if (setups.length !== 1) throw new Error('The setup ran again');
  });
  const output = page.getByRole('status');
  await expect(output).toHaveText('Grace');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(output).toHaveText('Ada');
});

test('a reset that waits does nothing after the stop', async ({ page, open }) => {
  await open(NAME_FORM);
  const name = await page.evaluate(async () => {
    const { bind, signal } = swarupa;
    const value = signal('Grace');
    const stop = bind(document.querySelector('input') as HTMLInputElement, 'value', value);
    const form = document.querySelector('form') as HTMLFormElement;
    form.reset();
    form.reset();
    stop();
    await new Promise((resolve) => setTimeout(resolve, 50));
    return value.value;
  });
  expect(name).toBe('Grace');
});

test('a select follows its options, and the signal wins', async ({ page, open }) => {
  await open('<label>Size <select></select></label> <output></output>');
  await page.evaluate(() => {
    const { bind, signal, text } = swarupa;
    const select = document.querySelector('select') as HTMLSelectElement;
    const size = signal('m');
    bind(select, 'value', size);
    text(document.querySelector('output') as HTMLOutputElement, () => size.value);
    select.append(...['s', 'm', 'l'].map((name) => new Option(name)));
  });
  const select = page.getByRole('combobox', { name: 'Size' });
  const output = page.getByRole('status');
  await expect(select).toHaveValue('m');

  await page.evaluate(() => document.querySelectorAll('option')[1]?.remove());
  await expect(select).toHaveValue('');
  await expect(output).toHaveText('m');

  await page.evaluate(() => document.querySelector('select')?.append(new Option('m')));
  await expect(select).toHaveValue('m');

  await select.selectOption('l');
  await expect(output).toHaveText('l');
});
