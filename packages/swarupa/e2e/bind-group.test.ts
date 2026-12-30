import { expect, test } from './library.ts';

const ORDER = `<form>
  <fieldset class="size"><legend>Size</legend>
    <label><input type="radio" name="size" value="s"> Small</label>
    <label><input type="radio" name="size" value="m" checked> Medium</label>
  </fieldset>
  <fieldset class="extras"><legend>Extras</legend>
    <label><input type="checkbox" name="extra" value="card" checked> Card</label>
    <label><input type="checkbox" name="extra" value="paper"> Paper</label>
  </fieldset>
  <label>Days <select multiple><option selected>Monday</option><option>Friday</option></select></label>
  <output></output>
  <button type="button">Change</button> <button type="reset">Reset</button>
</form>`;

test('a group follows the user, the code and a form reset', async ({ page, open }) => {
  await open(ORDER);
  await page.evaluate(() => {
    const { bindGroup, bindText, on, signal } = swarupa;
    const find = <T extends Element>(selector: string) => document.querySelector(selector) as T;
    const size = signal('s');
    const extras = signal(['paper']);
    const days = signal(['Friday']);
    bindGroup(find<HTMLFieldSetElement>('.size'), size);
    bindGroup(find<HTMLFieldSetElement>('.extras'), extras);
    bindGroup(find<HTMLSelectElement>('select'), days);
    bindText(find('output'), () => JSON.stringify([size.value, extras.value, days.value]));
    on(find<HTMLButtonElement>('button'), 'click', () => {
      size.value = '';
      extras.value = [];
      days.value = ['Friday'];
    });
  });
  const small = page.getByRole('radio', { name: 'Small' });
  const medium = page.getByRole('radio', { name: 'Medium' });
  const card = page.getByRole('checkbox', { name: 'Card' });
  const paper = page.getByRole('checkbox', { name: 'Paper' });
  const days = page.getByRole('listbox', { name: 'Days' });
  const output = page.getByRole('status');
  await expect(small).toBeChecked();
  await expect(card).not.toBeChecked();
  await expect(paper).toBeChecked();
  await expect(days).toHaveValues(['Friday']);

  await small.focus();
  await page.keyboard.press('ArrowDown');
  await expect(medium).toBeChecked();
  await card.check();
  await days.selectOption(['Monday', 'Friday']);
  await expect(output).toHaveText('["m",["card","paper"],["Monday","Friday"]]');

  await page.getByRole('button', { name: 'Change' }).click();
  await expect(medium).not.toBeChecked();
  await expect(card).not.toBeChecked();
  await expect(days).toHaveValues(['Friday']);

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(output).toHaveText('["m",["card"],["Monday"]]');
  await expect(medium).toBeChecked();
  await expect(card).toBeChecked();
});

test('a checkbox of each() that comes later shows the signal', async ({ page, open }) => {
  await open(`<fieldset><legend>Extras</legend><template>
    <label><input type="checkbox"> <span></span></label>
  </template></fieldset> <output></output> <button>Load</button>`);
  await page.evaluate(() => {
    const { bindAttr, bindGroup, bindText, each, on, signal } = swarupa;
    const group = document.querySelector('fieldset') as HTMLFieldSetElement;
    const names = signal(['card']);
    const extras = signal(['paper', 'gone']);
    bindGroup(group, extras);
    each(
      group,
      () => names.value,
      (name) => name,
      ({ get }, name) => {
        bindAttr(get('input'), 'value', () => name.value);
        bindText(get('span'), () => name.value);
      },
    );
    bindText(document.querySelector('output') as HTMLOutputElement, () => extras.value.join());
    on(document.querySelector('button') as HTMLButtonElement, 'click', () => {
      names.value = ['paper', 'card'];
    });
  });
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.getByRole('checkbox', { name: 'paper' })).toBeChecked();
  const output = page.getByRole('status');
  await expect(output).toHaveText('paper,gone');
  // Only the values on the page stay, in the order of the page.
  await page.getByRole('checkbox', { name: 'card' }).check();
  await expect(output).toHaveText('paper,card');
});

test('a refused choice goes back to the signal', async ({ page, open }) => {
  await open(ORDER);
  await page.evaluate(() => {
    const only = {
      get value() {
        return 'm';
      },
      set value(_next: string) {},
    };
    swarupa.bindGroup(document.querySelector('.size') as HTMLFieldSetElement, only);
  });
  await page.getByRole('radio', { name: 'Small' }).click();
  await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked();
});

test('a reset works with a getter that makes a new array each time', async ({ page, open }) => {
  await open(`${ORDER} <p role="alert"></p>`);
  await page.evaluate(() => {
    const { bindGroup, bindText, signal } = swarupa;
    const text = signal('paper');
    bindGroup(document.querySelector('.extras') as HTMLFieldSetElement, {
      get value() {
        return text.value.split(',').filter(Boolean);
      },
      set value(next) {
        text.value = next.join();
      },
    });
    bindText(document.querySelector('[role=alert]') as HTMLElement, () => text.value);
  });
  const text = page.getByRole('alert');
  await page.getByRole('checkbox', { name: 'Card' }).check();
  await expect(text).toHaveText('card,paper');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(text).toHaveText('card');
  await expect(page.getByRole('checkbox', { name: 'Paper' })).not.toBeChecked();
});
