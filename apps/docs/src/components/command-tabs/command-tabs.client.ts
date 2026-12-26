import { bindAttr, bindClass, define, on, signal } from 'swarupa';
import { tabAfter } from '#lib/tabs.shared.ts';

const KEY = 'package-manager';

function readManager(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function saveManager(manager: string) {
  try {
    localStorage.setItem(KEY, manager);
  } catch {
    // The browser can block the storage. The choice then lasts until the page closes.
  }
}

/** All commands of the site share it. */
const selected = signal(readManager());

define('command-tabs', ({ queryAll }) => {
  const tabs = queryAll('button');
  const panels = queryAll('.panel');
  const managers = tabs.map((tab) => tab.dataset.manager ?? '');
  /** A saved name can be unknown. Then the first tab is the selected one. */
  const selectedIndex = () => Math.max(0, managers.indexOf(selected.value ?? ''));

  function select(index: number) {
    const manager = managers[index] ?? '';
    selected.value = manager;
    saveManager(manager);
  }

  for (const [index, tab] of tabs.entries()) {
    const isSelected = () => selectedIndex() === index;
    bindAttr(tab, 'aria-selected', () => String(isSelected()));
    bindAttr(tab, 'tabindex', () => (isSelected() ? '0' : '-1'));
    const panel = panels[index];
    if (panel) bindClass(panel, 'is-selected', isSelected);
    on(tab, 'click', () => select(index));
    on(tab, 'keydown', (event) => {
      const next = tabAfter(event.key, index, tabs.length);
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next]?.focus();
    });
  }
});
