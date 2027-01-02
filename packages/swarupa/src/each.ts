import { createContext, type SetupContext } from './define.ts';
import { nameOf } from './name.ts';
import { createScope, onCleanup, type Scope, undoWork } from './scope.ts';
import { effect, type ReadonlySignal, type Signal, signal, untracked } from './signals.ts';
import type { Fn } from './types.ts';

interface Row<T> {
  element: HTMLElement;
  item: Signal<T>;
  scope: Scope;
}

/** The markup of a row, from the `<template>` that is a child of the list. */
function readList(list: HTMLElement) {
  const template = list.querySelector<HTMLTemplateElement>(':scope > template');
  const markup = template?.content.firstElementChild;
  if (!markup) throw new Error(`The list ${nameOf(list)} has no <template> with one element`);
  return { template: template as HTMLTemplateElement, markup };
}

/** Put `element` after `previous`. A row that is already in the list keeps the focus (ADR 0005). */
function placeAfter(previous: Element, element: Element) {
  const list = previous.parentElement;
  // Some browsers do not have moveBefore(). The browser does not permit it for a new element.
  if (list?.moveBefore && element.parentElement === list) {
    // The document, or a shadow root.
    const root = list.getRootNode() as Document;
    const active = root.activeElement as HTMLElement;
    list.moveBefore(element, previous.nextSibling);
    // Firefox takes the focus from a <textarea>. An element in a row can also take it, and keeps it.
    // Without this check, each move calls focus(), and the browser then calculates the layout.
    if (element.contains(active) && !list.contains(root.activeElement)) {
      active.focus({ preventScroll: true });
    }
  } else {
    previous.after(element);
  }
}

/**
 * The row that `current` must follow, if all the rows from `ids[index]` to there have their correct
 * sequence already. New rows are not on the page, so `elements` does not have them.
 */
function findPlace(
  current: Element,
  ids: readonly string[],
  index: number,
  elements: ReadonlyMap<string, Element>,
) {
  let last: Element | undefined;
  while (index < ids.length) {
    const element = elements.get(ids[index++] as string);
    if (!element) continue;
    if (element === current) return last;
    if (last && last.nextElementSibling !== element) return;
    last = element;
  }
}

/**
 * Keep one row in `list` for each item. A row with the same key keeps its element. `setup` runs one
 * time for each row, with the context of the row and a signal that has its item.
 */
export function each<T>(
  list: HTMLElement,
  items: () => readonly T[],
  key: (item: T) => string | number,
  setup: (row: SetupContext, item: ReadonlySignal<T>) => void,
): void {
  const { template, markup } = readList(list);
  const rows = new Map<string, Row<T>>();

  const newElement = (id: string) => {
    const element = markup.cloneNode(true) as HTMLElement;
    element.dataset.key = id;
    return element;
  };

  const addRow = (id: string, value: T, element: HTMLElement) => {
    const item = signal(value);
    const scope = createScope();
    rows.set(id, { element, item, scope });
    scope.setUp(() => setup(createContext(element), item));
  };

  const update = (next: Map<string, T>) => {
    let failure: { error: unknown } | undefined;
    /** Start or stop a row. It throws only when reportError() does, and the other rows continue. */
    const attempt = (fn: Fn) => {
      try {
        fn();
      } catch (error) {
        failure ??= { error };
      }
    };

    // Not from the page, because other code can remove the element of a row.
    for (const [id, { scope }] of rows) {
      if (next.has(id)) continue;
      attempt(() => scope.dispose());
      rows.delete(id);
    }
    // It is slow to read the key of each element, so a row that started gives its own.
    const startedKeys = new Map<Element, string>();
    for (const [id, { element }] of rows) startedKeys.set(element, id);
    // The rows on the page can come from the server, or from an earlier setup of the component.
    const elements = new Map<string, HTMLElement>();
    for (const element of list.querySelectorAll<HTMLElement>(':scope > [data-key]')) {
      const id = startedKeys.get(element) ?? element.dataset.key ?? '';
      const row = rows.get(id);
      const isRow = row ? row.element === element : next.has(id) && !elements.has(id);
      if (isRow) elements.set(id, element);
      else element.remove();
    }

    const ids = [...next.keys()];
    let index = 0;
    let staying: Element | undefined;
    let previous: Element = template;
    for (const [id, value] of next) {
      const row = rows.get(id);
      const element = row?.element ?? elements.get(id) ?? newElement(id);
      const current = previous.nextElementSibling;
      // If only `current` is in the way, it moves, and not all the rows after it.
      if (current?.nextElementSibling === element && current !== staying) {
        const place = findPlace(current, ids, index, elements);
        // When two neighbors change places, the second one moves up, and the first one keeps the focus.
        if (place && place !== element) placeAfter(place, current);
        // Without this, each row that moves up looks for the place again.
        else staying = current;
      }
      index++;
      if (previous.nextElementSibling !== element) placeAfter(previous, element);
      previous = element;
      if (row) row.item.value = value;
      else attempt(() => addRow(id, value, element));
    }
    if (failure) throw failure.error;
  };

  try {
    effect(() => {
      const next = new Map<string, T>();
      for (const item of items()) {
        const id = String(key(item));
        if (next.has(id)) throw new Error(`The list ${nameOf(list)} has the key "${id}" two times`);
        next.set(id, item);
      }
      untracked(() => update(next));
    });
  } finally {
    // Also when the first run throws, because it can have rows already.
    onCleanup(() => undoWork({ cleanups: [...rows.values()].map((row) => row.scope).reverse() }));
  }
}
