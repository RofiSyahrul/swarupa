import { define, savedSignal } from 'swarupa';
import { bindTabs } from '#lib/tabs.browser.ts';

/** All commands of the site share it. */
const selected = savedSignal('package-manager');

define('command-tabs', ({ queryAll }) => {
  const tabs = queryAll('button');
  const managers = tabs.map((tab) => tab.dataset.manager ?? '');
  /** A saved name can be unknown. Then the first tab is the selected one. */
  const getSelected = () => Math.max(0, managers.indexOf(selected.value ?? ''));

  function select(index: number) {
    selected.value = managers[index] ?? '';
  }

  bindTabs({ tabs, panels: queryAll('.panel'), getSelected, select });
});
