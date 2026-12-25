import assert from 'node:assert/strict';
import { test } from 'node:test';
import { within } from '@testing-library/dom';
import { define } from './define.ts';
import { flush } from './flush.ts';
import { readAttr } from './read-attr.ts';
import { effect } from './signals.ts';
import { page } from './testing/dom.ts';

/** Wait until the browser reported the changes of the attributes, and the effects ran. */
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

test('readAttr has the text of the attribute at the start, and null without the attribute', () => {
  const element = page('<details open aria-label="Menu"></details>');
  assert.equal(readAttr(element, 'aria-label').value, 'Menu');
  assert.equal(readAttr(element, 'open').value, '', 'an empty attribute is not null');
  assert.equal(readAttr(element, 'title').value, null);
});

test('a later change of the attribute updates the signal and runs its effects', async () => {
  const element = page('<details></details>');
  const open = readAttr(element, 'open');
  const seen: (string | null)[] = [];
  const stop = effect(() => {
    seen.push(open.value);
  });
  element.setAttribute('open', '');
  await nextTask();
  element.removeAttribute('open');
  await nextTask();
  assert.deepEqual(seen, [null, '', null]);
  stop();
});

test('an attribute that gets the same value again, and another attribute, run no effect', async () => {
  const element = page('<p title="One"></p>');
  const title = readAttr(element, 'title');
  let runs = 0;
  const stop = effect(() => {
    title.value;
    runs++;
  });
  element.setAttribute('title', 'One');
  element.setAttribute('lang', 'en');
  await nextTask();
  assert.equal(runs, 1);
  element.setAttribute('title', 'Two');
  await nextTask();
  assert.equal(runs, 2);
  stop();
});

test('readAttr accepts a name in another case, as HTML does', async () => {
  const element = page('<p tabindex="1"></p>');
  const tabIndex = readAttr(element, 'tabIndex');
  element.setAttribute('tabindex', '2');
  await nextTask();
  assert.equal(tabIndex.value, '2');
});

test('code cannot write the signal', () => {
  const title = readAttr(page('<p title="One"></p>'), 'title') as { value: string | null };
  assert.throws(() => {
    title.value = 'Two';
  }, TypeError);
  assert.equal(title.value, 'One');
});

test('readAttr follows the host, a child and an SVG element', async () => {
  let values = () => [] as (string | null)[];
  define('follow-parts', ({ host, get }) => {
    const signals = [
      readAttr(host, 'data-size'),
      readAttr(get('button'), 'aria-expanded'),
      readAttr(get('svg'), 'viewBox'),
    ];
    values = () => signals.map(({ value }) => value);
  });
  const host = page(
    '<follow-parts data-size="s"><button aria-expanded="false">Menu</button><svg viewBox="0 0 1 1"></svg></follow-parts>',
  );
  flush();
  assert.deepEqual(values(), ['s', 'false', '0 0 1 1']);

  host.setAttribute('data-size', 'm');
  within(host).getByRole('button', { name: 'Menu' }).setAttribute('aria-expanded', 'true');
  host.querySelector('svg')?.setAttribute('viewBox', '0 0 2 2');
  await nextTask();
  assert.deepEqual(values(), ['m', 'true', '0 0 2 2']);
});

test('readAttr stops with its scope, and a new setup reads the attribute again', async () => {
  const signals: { readonly value: string | null }[] = [];
  define('follow-host', ({ host }) => {
    signals.push(readAttr(host, 'title'));
  });
  const values = () => signals.map(({ value }) => value);
  const host = page('<follow-host title="One"></follow-host>');
  flush();
  host.setAttribute('title', 'Two');
  await nextTask();
  assert.deepEqual(values(), ['Two']);

  host.remove();
  flush();
  host.setAttribute('title', 'Three');
  await nextTask();
  assert.deepEqual(values(), ['Two'], 'the signal keeps its last value');

  document.body.append(host);
  flush();
  assert.deepEqual(values(), ['Two', 'Three']);
  host.setAttribute('title', 'Four');
  await nextTask();
  assert.deepEqual(values(), ['Two', 'Four']);
});
