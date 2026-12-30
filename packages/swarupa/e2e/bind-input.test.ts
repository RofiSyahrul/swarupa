import { expect, test } from './library.ts';

/** `<name-form>` binds its input to a signal, and its output shows the signal. */
const defineNameForm = () => {
  const { bindInput, bindText, define, signal } = swarupa;
  define('name-form', ({ get }) => {
    const input = get('input.name');
    const name = signal(input.value);
    bindInput(input, 'value', name);
    bindText(get('output'), () => name.value);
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
    const { bindInput, bindText, signal } = swarupa;
    const code = signal('AD');
    const upper = {
      get value() {
        return code.value;
      },
      set value(next) {
        code.value = next.toUpperCase();
      },
    };
    bindInput(document.querySelector('input') as HTMLInputElement, 'value', upper);
    bindText(document.querySelector('output') as HTMLOutputElement, () => code.value);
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
    const { bindInput, signal } = swarupa;
    // The browser changes 500 to 100. A read of the input would thus change the signal.
    const size = signal(500);
    const form = document.querySelector('form') as HTMLFormElement;
    bindInput(document.querySelector('input') as HTMLInputElement, 'valueAsNumber', size);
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

test('the signal wins when code changes it during a reset', async ({ page, open }) => {
  await open(`<form>
    <label>Name <input value="Ada"></label>
    <button type="reset">Reset</button>
  </form> <output></output>`);
  await page.evaluate(() => {
    const { bindInput, bindText, on, signal } = swarupa;
    const name = signal('Grace');
    bindInput(document.querySelector('input') as HTMLInputElement, 'value', name);
    on(document.querySelector('form') as HTMLFormElement, 'reset', () => {
      name.value = 'Alan';
    });
    bindText(document.querySelector('output') as HTMLOutputElement, () => name.value);
  });
  const input = page.getByRole('textbox', { name: 'Name' });
  await expect(input).toHaveValue('Grace');
  await page.getByRole('button', { name: 'Reset' }).click();
  // The read after the reset is then complete.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
  await expect(input).toHaveValue('Alan');
  await expect(page.getByRole('status')).toHaveText('Alan');
});

test('a reset wins over a change directly before it', async ({ page, open }) => {
  await open('<form><label>Name <input value="Ada"></label></form>');
  const values = await page.evaluate(async () => {
    const { bindInput, signal } = swarupa;
    const input = document.querySelector('input') as HTMLInputElement;
    const name = signal('');
    bindInput(input, 'value', name);
    name.value = 'Grace';
    input.form?.reset();
    await new Promise((resolve) => setTimeout(resolve, 50));
    return [input.value, name.value];
  });
  expect(values).toEqual(['Ada', 'Ada']);
});

test('a reset works after the component moved to another form', async ({ page, open }) => {
  await open(`<form id="first"><name-field><input aria-label="Name" value="Ada"></name-field></form>
    <form id="second"><button type="reset">Reset</button></form> <output></output>`);
  await page.evaluate(async () => {
    const { bindInput, bindText, define, signal } = swarupa;
    const setups: string[] = [];
    define('name-field', ({ get }) => {
      setups.push('setup');
      const name = signal('Grace');
      bindInput(get('input'), 'value', name);
      bindText(document.querySelector('output') as HTMLOutputElement, () => name.value);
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
    const { bindInput, signal } = swarupa;
    const value = signal('Grace');
    const stop = bindInput(document.querySelector('input') as HTMLInputElement, 'value', value);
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
    const { bindInput, bindText, signal } = swarupa;
    const select = document.querySelector('select') as HTMLSelectElement;
    const size = signal('m');
    bindInput(select, 'value', size);
    bindText(document.querySelector('output') as HTMLOutputElement, () => size.value);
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

test('a select follows the options of each() until the stop', async ({ page, open }) => {
  await open(`<label>Size <select><template><option></option></template></select></label>`);
  await page.evaluate(() => {
    const { bindInput, bindText, define, each, on, signal } = swarupa;
    define('size-page', ({ host }) => {
      const select = document.querySelector('select') as HTMLSelectElement;
      const sizes = signal(['s', 'm']);
      const stop = bindInput(select, 'value', signal('m'));
      each(
        select,
        () => sizes.value,
        (size) => size,
        ({ host: option }, size) => bindText(option, () => size.value),
      );
      on(host, 'click', () => {
        sizes.value = ['m', 'l', 's'];
      });
      on(host, 'dblclick', () => {
        stop();
        sizes.value = ['l', 's'];
      });
    });
    document.body.append(document.createElement('size-page'));
  });
  const select = page.getByRole('combobox', { name: 'Size' });
  await expect(select).toHaveValue('m');
  const host = page.locator('size-page');
  await host.dispatchEvent('click');
  await expect(select.getByRole('option')).toHaveText(['m', 'l', 's']);
  await expect(select).toHaveValue('m');
  // After the stop, the browser selects the first option.
  await host.dispatchEvent('dblclick');
  await expect(select).toHaveValue('l');
});

test('a textarea, a number and a checkbox stay equal to their signals', async ({ page, open }) => {
  await open(`<label>Note <textarea></textarea></label>
    <label>Count <input type="number"></label>
    <label>Done <input type="checkbox"></label>
    <output></output> <button>Clear</button>`);
  await page.evaluate(() => {
    const { bindInput, bindText, on, signal } = swarupa;
    const [count, done] = document.querySelectorAll('input');
    const values = { note: signal('One'), count: signal(5), done: signal(true) };
    bindInput(document.querySelector('textarea') as HTMLTextAreaElement, 'value', values.note);
    bindInput(count as HTMLInputElement, 'valueAsNumber', values.count);
    bindInput(done as HTMLInputElement, 'checked', values.done);
    const output = document.querySelector('output') as HTMLOutputElement;
    bindText(output, () => [values.note.value, values.count.value, values.done.value].join());
    on(document.querySelector('button') as HTMLButtonElement, 'click', () => {
      values.note.value = '';
      values.count.value = Number.NaN;
      values.done.value = true;
    });
  });
  const note = page.getByRole('textbox', { name: 'Note' });
  const count = page.getByRole('spinbutton', { name: 'Count' });
  const done = page.getByRole('checkbox', { name: 'Done' });
  const output = page.getByRole('status');
  await expect(note).toHaveValue('One');
  await expect(count).toHaveValue('5');
  await expect(done).toBeChecked();

  await note.fill('Two');
  await count.fill('');
  // The number is not complete after the first key and after the point.
  await count.pressSequentially('-1.5');
  await expect(count).toHaveValue('-1.5');
  await done.uncheck();
  await expect(output).toHaveText('Two,-1.5,false');

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(note).toHaveValue('');
  await expect(count).toHaveValue('');
  await expect(done).toBeChecked();
});

test('the signal wins when code replaces the text in a textarea', async ({ page, open }) => {
  await open('<label>Note <textarea>One</textarea></label>');
  await page.evaluate(() => {
    const note = document.querySelector('textarea') as HTMLTextAreaElement;
    swarupa.bindInput(note, 'value', swarupa.signal('One'));
    note.textContent = 'Two';
  });
  await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('One');
});
