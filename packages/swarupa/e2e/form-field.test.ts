import type { Page } from '@playwright/test';
import { expect, test } from './library.ts';

/** In Firefox, the message of the browser would cover a button directly below the component. */
const FORM = `
  <form>
    <button>Send</button> <button type="reset">Reset</button>
    <fieldset aria-label="Food">
      <rate-field name="food"><button type="button">Good</button></rate-field>
    </fieldset>
  </form>`;

/** Define a form field as the guide "Forms" does. */
const define = (page: Page) =>
  page.evaluate(async () => {
    const { define, effect, exposeProp, on } = swarupa;
    define(
      'rate-field',
      ({ host, get, internals }) => {
        const value = exposeProp(host as HTMLElement & { value: string }, 'value', '');
        host.dataset.setups = String(Number(host.dataset.setups ?? 0) + 1);
        effect(() => {
          internals.setFormValue(value.value);
          internals.setValidity(
            { valueMissing: !value.value },
            value.value ? '' : 'Select a rating',
            get('button'),
          );
        });
        on(get('button'), 'click', () => {
          value.value = 'good';
        });
        on(document, 'reset', (event) => {
          if (event.target === internals.form && !event.defaultPrevented) value.value = '';
        });
      },
      { formAssociated: true },
    );
    await Promise.resolve();
  });

const formOf = (page: Page) =>
  page.evaluate(() => {
    const form = document.querySelector('form') as HTMLFormElement;
    return { data: [...new FormData(form)], isValid: form.checkValidity() };
  });

const EMPTY = { data: [['food', '']], isValid: false };
const GOOD = { data: [['food', 'good']], isValid: true };

test('the form refuses an incorrect form field, and sends a correct one', async ({
  page,
  open,
}) => {
  await open(FORM);
  await define(page);
  const good = page.getByRole('button', { name: 'Good' });
  const address = page.url();

  await page.getByRole('button', { name: 'Send' }).click();
  await expect(good).toBeFocused();
  expect(page.url()).toBe(address);

  await good.click();
  await page.route('**/?food=*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Sent</h1>' }),
  );
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page).toHaveURL(`${address}?food=good`);
});

test('a form field works after it leaves the page and returns', async ({ page, open }) => {
  await open(FORM);
  await define(page);
  await page.getByRole('button', { name: 'Good' }).click();
  await page.evaluate(async () => {
    const field = document.querySelector('rate-field') as HTMLElement;
    const parent = field.parentElement;
    field.remove();
    await Promise.resolve();
    parent?.append(field);
    await Promise.resolve();
  });
  await expect(page.locator('rate-field')).toHaveAttribute('data-setups', '2');
  expect(await formOf(page)).toEqual(GOOD);
});

test('a form field follows a reset, but not one that the page prevents', async ({ page, open }) => {
  await open(FORM);
  await define(page);
  const reset = page.getByRole('button', { name: 'Reset' });
  await page.getByRole('button', { name: 'Good' }).click();

  await page.evaluate(() => {
    document
      .querySelector('form')
      ?.addEventListener('reset', (event) => event.preventDefault(), { once: true });
  });
  await reset.click();
  expect(await formOf(page)).toEqual(GOOD);

  await reset.click();
  expect(await formOf(page)).toEqual(EMPTY);
});

test('a disabled fieldset also disables a form field', async ({ page, open }) => {
  await open(FORM);
  await define(page);
  const disable = (isDisabled: boolean) =>
    page.evaluate((next) => {
      (document.querySelector('fieldset') as HTMLFieldSetElement).disabled = next;
    }, isDisabled);

  await disable(true);
  await expect(page.getByRole('button', { name: 'Good' })).toBeDisabled();
  expect(await formOf(page)).toEqual({ data: [], isValid: true });
  await disable(false);
  expect(await formOf(page)).toEqual(EMPTY);
});

test('a component without the option can take its internals itself', async ({ page, open }) => {
  await open('<plain-box></plain-box>');
  const isPossible = await page.evaluate(async () => {
    let internals: ElementInternals | undefined;
    swarupa.define('plain-box', ({ host }) => {
      internals = host.attachInternals();
    });
    await Promise.resolve();
    return internals instanceof ElementInternals;
  });
  expect(isPossible).toBe(true);
});
