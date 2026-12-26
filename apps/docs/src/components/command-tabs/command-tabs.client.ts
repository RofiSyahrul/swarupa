import { define, signal } from 'swarupa';
import { bindTabs } from '#lib/tabs.browser.ts';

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
  const managers = tabs.map((tab) => tab.dataset.manager ?? '');
  /** A saved name can be unknown. Then the first tab is the selected one. */
  const getSelected = () => Math.max(0, managers.indexOf(selected.value ?? ''));

  function select(index: number) {
    const manager = managers[index] ?? '';
    selected.value = manager;
    saveManager(manager);
  }

  bindTabs({ tabs, panels: queryAll('.panel'), getSelected, select });
});
