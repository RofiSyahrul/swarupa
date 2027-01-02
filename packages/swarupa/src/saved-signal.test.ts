import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { flush } from './flush.ts';
import { savedSignal } from './saved-signal.ts';
import { createScope } from './scope.ts';
import { effect, type Signal } from './signals.ts';
import './testing/dom.ts';

beforeEach(() => localStorage.clear());

/** What the browser does after a change in another tab. Without a key, the other tab called clear(). */
function changeInOtherTab(key: string | null, text: string | null) {
  if (key === null) localStorage.clear();
  else if (text === null) localStorage.removeItem(key);
  else localStorage.setItem(key, text);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: text }));
}

/** What the browser does when it shows a page again after the Back button. */
const comeBack = () => window.dispatchEvent(new Event('pageshow'));

const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((part) => typeof part === 'string');

function parseTexts(value: unknown): string[] {
  if (!isTexts(value)) throw new Error('This is not a list of texts');
  return value;
}

test('without parse, the value and the storage have the same text, or none', () => {
  const theme = savedSignal('theme');
  assert.equal(theme.value, null);
  theme.value = 'dark';
  assert.equal(theme.value, 'dark');
  assert.equal(localStorage.getItem('theme'), 'dark');
  assert.equal(savedSignal('theme').value, 'dark');
  theme.value = '';
  assert.equal(savedSignal('theme').value, '');
  theme.value = null;
  assert.equal(theme.value, null);
  assert.equal(localStorage.getItem('theme'), null);
});

test('with parse, the storage has JSON, and the value is the result of parse', () => {
  const names = savedSignal('names', { parse: parseTexts });
  assert.equal(names.value, null);
  names.value = ['Ada', 'Alan'];
  assert.deepEqual(names.value, ['Ada', 'Alan']);
  assert.equal(localStorage.getItem('names'), '["Ada","Alan"]');
  assert.deepEqual(savedSignal('names', { parse: parseTexts }).value, ['Ada', 'Alan']);
  names.value = null;
  assert.equal(localStorage.getItem('names'), null);
});

test('parse can change the value, such as a text into a date', () => {
  const parse = (value: unknown) => new Date(String(value));
  savedSignal('visit', { parse }).value = new Date('2026-12-30T10:00:00Z');
  const visit = savedSignal('visit', { parse });
  assert.equal(visit.value?.getTime(), Date.UTC(2026, 11, 30, 10));
});

test('old data gives null, and the next write replaces it', () => {
  for (const old of ['{"names":[]}', 'Ada, Alan', '']) {
    localStorage.setItem('names', old);
    const names = savedSignal('names', { parse: parseTexts });
    assert.equal(names.value, null, old);
    names.value = ['Ada'];
    assert.equal(localStorage.getItem('names'), '["Ada"]');
  }
});

test('a write runs the effects that read the signal', () => {
  const theme = savedSignal('theme');
  const seen: (string | null)[] = [];
  const stop = effect(() => {
    seen.push(theme.value);
  });
  theme.value = 'dark';
  flush();
  assert.deepEqual(seen, [null, 'dark']);
  stop();
});

test('a value that JSON cannot contain throws an error, and changes nothing', () => {
  const data = savedSignal('data', { parse: (value) => value });
  data.value = 'old';
  const circle: Record<string, unknown> = {};
  circle.self = circle;
  assert.throws(() => {
    data.value = circle;
  }, TypeError);
  assert.equal(data.value, 'old');
  assert.equal(localStorage.getItem('data'), '"old"');
});

test('a blocked storage, or a full one, gives no error, and the signal keeps its value', () => {
  const fail = () => {
    throw new DOMException('The storage is blocked', 'SecurityError');
  };
  const blocked = savedSignal('theme', { storage: fail });
  const refused = savedSignal('theme', {
    storage: () => ({ getItem: fail, setItem: fail, removeItem: fail }),
  });
  for (const theme of [blocked, refused]) {
    assert.equal(theme.value, null);
    theme.value = 'dark';
    assert.equal(theme.value, 'dark');
    theme.value = null;
    assert.equal(theme.value, null);
  }
});

test('storage selects another storage', () => {
  const saved = new Map<string, string>();
  const own = savedSignal('tab', {
    storage: () => ({
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, text) => saved.set(key, text),
      removeItem: (key) => saved.delete(key),
    }),
  });
  own.value = 'first';
  assert.deepEqual([...saved], [['tab', 'first']]);
  own.value = null;
  assert.equal(saved.size, 0);
  const tab = savedSignal('tab', { storage: () => sessionStorage });
  tab.value = 'second';
  assert.equal(sessionStorage.getItem('tab'), 'second');
  assert.equal(localStorage.getItem('tab'), null);
  tab.value = null;
});

test('the signal follows its key in the other tabs until its scope goes away', () => {
  const scope = createScope();
  let theme: Signal<string | null> | undefined;
  let names: Signal<string[] | null> | undefined;
  scope.run(() => {
    theme = savedSignal('theme');
    names = savedSignal('names', { parse: parseTexts });
  });
  changeInOtherTab('theme', 'dark');
  assert.equal(theme?.value, 'dark');
  changeInOtherTab('names', '["Ada"]');
  assert.deepEqual(names?.value, ['Ada']);
  assert.equal(theme?.value, 'dark');
  changeInOtherTab('theme', null);
  assert.equal(theme?.value, null);
  changeInOtherTab('theme', 'light');
  changeInOtherTab(null, null);
  assert.equal(theme?.value, null);
  assert.equal(names?.value, null);
  scope.dispose();
  changeInOtherTab('theme', 'dark');
  assert.equal(theme?.value, null);
});

test('a change of another key does not replace a value that the storage refused', () => {
  const theme = savedSignal('theme', {
    storage: () => ({
      getItem: () => 'light',
      setItem: () => {
        throw new DOMException('The storage is full', 'QuotaExceededError');
      },
      removeItem: () => {},
    }),
  });
  theme.value = 'dark';
  changeInOtherTab('names', '["Ada"]');
  assert.equal(theme.value, 'dark');
});

test('when the page comes back, the signal has the newest value, until its scope goes away', () => {
  const scope = createScope();
  let theme: Signal<string | null> | undefined;
  scope.run(() => {
    theme = savedSignal('theme');
  });
  localStorage.setItem('theme', 'dark');
  comeBack();
  assert.equal(theme?.value, 'dark');
  localStorage.removeItem('theme');
  comeBack();
  assert.equal(theme?.value, null);
  scope.dispose();
  localStorage.setItem('theme', 'light');
  comeBack();
  assert.equal(theme?.value, null);
});

test('a value that the storage refused stays when the page comes back, but not after a change', () => {
  const fail = () => {
    throw new DOMException('The storage is full', 'QuotaExceededError');
  };
  for (const refuse of [fail, () => {}]) {
    let text = 'light';
    const theme = savedSignal('theme', {
      storage: () => ({ getItem: () => text, setItem: refuse, removeItem: refuse }),
    });
    for (const refused of ['dark', null]) {
      theme.value = refused;
      comeBack();
      assert.equal(theme.value, refused);
    }
    text = 'blue';
    comeBack();
    assert.equal(theme.value, 'blue');
  }
});

test('parse runs only after a change of the saved text', () => {
  let runs = 0;
  const parse = (value: unknown) => {
    runs++;
    return parseTexts(value);
  };
  localStorage.setItem('names', '["Ada"]');
  const names = savedSignal('names', { parse });
  names.value = ['Alan'];
  comeBack();
  changeInOtherTab('theme', 'dark');
  assert.equal(runs, 1);
  changeInOtherTab('names', '["Grace"]');
  assert.deepEqual(names.value, ['Grace']);
  assert.equal(runs, 2);
  changeInOtherTab('names', '{}');
  assert.equal(names.value, null);
});

test('the signal keeps its value when the browser blocks the storage later', () => {
  let isBlocked = false;
  const theme = savedSignal('theme', {
    storage: () => {
      if (isBlocked) throw new DOMException('The storage is blocked', 'SecurityError');
      return localStorage;
    },
  });
  theme.value = 'dark';
  isBlocked = true;
  changeInOtherTab('theme', 'light');
  assert.equal(theme.value, 'dark');
});
