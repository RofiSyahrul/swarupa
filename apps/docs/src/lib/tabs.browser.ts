import { bindAttr, bindClass, on } from 'swarupa';
import { tabAfter } from './tabs.shared.ts';

interface Tabs {
  tabs: HTMLElement[];
  /** The panels in the sequence of the tabs. */
  panels: HTMLElement[];
  /** The index of the selected tab. The tabs follow the signals that it reads. */
  getSelected: () => number;
  select: (index: number) => void;
}

/** Keeps the tabs and their panels equal to the selection, for the mouse and the keyboard. */
export function bindTabs({ tabs, panels, getSelected, select }: Tabs) {
  for (const [index, tab] of tabs.entries()) {
    const isSelected = () => getSelected() === index;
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
}
