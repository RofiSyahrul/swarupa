/** The components of the tests. Each `define…` function runs in the browser, so it uses no other code of this file. */
import type { Token } from 'swarupa';

declare global {
  /** The components that started and stopped, in this order. */
  var life: string[];
}

/** It reads its first value from the page. From 5, it has the class `high`. */
export const defineCounter = () => {
  const { bindAttr, bindClass, bindStyle, bindText, define, on, onCleanup, signal } = swarupa;
  globalThis.life = [];
  define('my-counter', ({ get }) => {
    const output = get('output');
    const count = signal(Number(output.textContent));
    life.push(`start ${count.value}`);
    onCleanup(() => life.push(`stop ${count.value}`));
    bindText(output, () => count.value);
    bindClass(output, 'high', () => count.value >= 5);
    bindStyle(output, 'opacity', () => (count.value >= 5 ? 0.5 : 1));
    bindAttr(output, 'title', () => `Value ${count.value}`);
    on(get('button'), 'click', () => {
      count.value++;
    });
  });
};

export const counterPart = (value: number, attributes = '') =>
  `<button>Count</button> <output ${attributes}>${value}</output>`;
export const counter = (value: number, attributes = '', outputAttributes = '') =>
  `<my-counter ${attributes}>${counterPart(value, outputAttributes)}</my-counter>`;

/** The state is in the parent, so a part inside it can change. */
export const defineOrder = () => {
  const { bindText, define, delegate, readFromParent, shareWithChildren, signal } = swarupa;
  const amount: Token<number> = Symbol('amount');
  define('my-order', ({ host }) => {
    const count = signal(0);
    shareWithChildren(host, amount, () => count.value);
    delegate(host, 'click', 'button.add', () => {
      count.value++;
    });
  });
  define('my-amount', ({ host }) => {
    const shared = readFromParent(host, amount);
    bindText(host, () => shared.value ?? '');
  });
};

export const orderPart = (name: string) =>
  `<button class="add">${name}</button> <my-amount role="status"></my-amount>`;

/** `<my-list>` reads its rows from the page, and `<my-data-list>` from JSON. Only the second one gives its rows to htmx. */
export const defineLists = () => {
  const { bindText, define, each, getJson, on, signal } = swarupa;
  for (const tag of ['my-list', 'my-data-list'] as const) {
    define(tag, ({ host, get, queryAll }) => {
      const names = signal(
        tag === 'my-list'
          ? queryAll('li').map((row) => row.dataset.key ?? '')
          : getJson<string[]>(host, 'names'),
      );
      const filter = signal('');
      on(get('button.add'), 'click', () => {
        names.value = [...names.value, 'Tea'];
      });
      on(get('button.filter'), 'click', () => {
        filter.value = 'Milk';
      });
      each(
        get('ul'),
        () => names.value.filter((name) => name.includes(filter.value)),
        (name) => name,
        ({ get, host }, name) => {
          bindText(get('span'), () => name.value);
          if (tag === 'my-data-list' && 'htmx' in globalThis) htmx.process(host);
        },
      );
    });
  }
};

export const row = (name: string) => `<li data-key="${name}"><span>${name}</span></li>`;
export const rowWithoutKey = (name: string) => `<li><span>${name}</span></li>`;

const TEMPLATE =
  '<template><li><span></span> <a hx-get="/part" hx-target="#part">Open</a></li></template>';
export const listContent = (...names: string[]) => `${TEMPLATE}${names.map(row).join('')}`;

const buttons = '<button class="add">Add</button> <button class="filter">Filter</button>';
export const list = (...names: string[]) =>
  `<my-list>${buttons}<ul id="rows">${listContent(...names)}</ul></my-list>`;
export const dataList = (...names: string[]) =>
  `<my-data-list>${buttons}<script type="application/json" data-json="names">${JSON.stringify(names)}</script>
  <ul id="rows">${listContent(...names)}</ul></my-data-list>`;
