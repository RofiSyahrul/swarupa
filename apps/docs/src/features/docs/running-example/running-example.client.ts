import { bindAttr, bindClass, define, on, signal } from 'swarupa';
import { tabAfter } from './running-example.shared.ts';

/**
 * The build makes one file for each script, so a page loads only the scripts of its examples. An
 * example with an Astro component does not run here.
 */
const scripts = import.meta.glob(['@examples/*/*.ts', '!@examples/city-filter/*']);

define('running-example', ({ host, get, queryAll }) => {
  // The example can have tabs of its own, so these names do not come from a role.
  const tabs = queryAll('[data-file-tab]');
  const panels = queryAll('[data-file-panel]');
  const selected = signal(0);

  for (const [index, tab] of tabs.entries()) {
    const isSelected = () => selected.value === index;
    bindAttr(tab, 'aria-selected', () => String(isSelected()));
    bindAttr(tab, 'tabindex', () => (isSelected() ? '0' : '-1'));
    const panel = panels[index];
    if (panel) bindClass(panel, 'is-selected', isSelected);
    on(tab, 'click', () => {
      selected.value = index;
    });
    on(tab, 'keydown', (event) => {
      const next = tabAfter(event.key, index, tabs.length);
      if (next === undefined) return;
      event.preventDefault();
      selected.value = next;
      tabs[next]?.focus();
    });
  }

  const { example } = host.dataset;
  const path = Object.keys(scripts).find((key) => key.endsWith(`/${example}/${example}.ts`));
  if (!path) return;
  scripts[path]?.().catch((error) => {
    // The browser also stops a script when the reader leaves the page. That is not an error.
    console.info(error);
    get('[data-load-error]').hidden = false;
  });
});
