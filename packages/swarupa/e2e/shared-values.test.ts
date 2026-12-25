import { expect, test } from './library.ts';

const PARENT = `
  import { define, on, shareWithChildren, signal } from '/swarupa.min.js';
  define('name-box', ({ host, get }) => {
    const count = signal(0);
    shareWithChildren(host, Symbol.for('name'), () => host.dataset.name + ' ' + count.value);
    on(get('button'), 'click', () => count.value++);
  });`;
const CHILD = `
  import { define, readFromParent, bindText } from '/swarupa.min.js';
  define('name-label', ({ host, get }) => {
    const name = readFromParent(host, Symbol.for('name'));
    bindText(get('output'), () => name.value ?? 'none');
  });`;

test('a child gets the value when its script loads before the script of its parent', async ({
  page,
  open,
}) => {
  await open(`
    <name-box data-name="Ada">
      <button>Add</button>
      <name-label><output></output></name-label>
    </name-box>`);
  const label = page.getByRole('status');
  await page.addScriptTag({ type: 'module', content: CHILD });
  await expect(label).toHaveText('none');
  await page.addScriptTag({ type: 'module', content: PARENT });
  await expect(label).toHaveText('Ada 0');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(label).toHaveText('Ada 1');
});

test('a child that moves keeps its state and gets the value of its new parent', async ({
  page,
  open,
}) => {
  await open(`
    <main>
      <theme-area aria-label="Light" role="region" data-theme="light">
        <theme-card><button>Move</button> <output></output></theme-card>
      </theme-area>
      <theme-area aria-label="Dark" role="region" data-theme="dark"></theme-area>
    </main>
    <footer></footer>`);
  await page.evaluate(() => {
    const { bindText, define, on, readFromParent, shareWithChildren, signal } = swarupa;
    const theme: import('../src/index.ts').Token<string> = Symbol('theme');
    define('theme-area', ({ host }) => {
      shareWithChildren(host, theme, () => host.dataset.theme ?? '');
    });
    define('theme-card', ({ host, get }) => {
      const moves = signal(0);
      const current = readFromParent(host, theme);
      bindText(get('output'), () => `${moves.value} ${current.value}`);
      on(get('button'), 'click', () => {
        const places = ['[data-theme="dark"]', 'footer', '[data-theme="light"]'];
        const place = document.querySelector(places[moves.value++ % 3] as string);
        // moveBefore() is a second way to move an element, and only some browsers have it.
        if ('moveBefore' in Element.prototype) place?.moveBefore(host, null);
        else place?.append(host);
      });
    });
  });
  const move = page.getByRole('button', { name: 'Move' });
  const statusIn = (name: string) => page.getByRole('region', { name }).getByRole('status');

  await expect(statusIn('Light')).toHaveText('0 light');
  await move.click();
  await expect(statusIn('Dark')).toHaveText('1 dark');
  await move.click();
  await expect(page.getByRole('contentinfo').getByRole('status')).toHaveText('2 undefined');
  await move.click();
  await expect(statusIn('Light')).toHaveText('3 light');
});
