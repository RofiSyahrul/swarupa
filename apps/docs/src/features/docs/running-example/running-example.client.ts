import { define, signal } from 'swarupa';
import { bindTabs } from '#lib/tabs.browser.ts';

/**
 * The build makes one file for each script, so a page loads only the scripts of its examples. The
 * examples of the landing page and of the demos, and the ones with their own page, do not run here.
 */
const scripts = import.meta.glob([
  '@examples/*/*.ts',
  '!@examples/{city-filter,planet-table,task-board,booking-form,page-header,reading-page}/*',
]);

define('running-example', ({ host, get, queryAll }) => {
  const selected = signal(0);

  // The example can have tabs of its own, so these names do not come from a role.
  bindTabs({
    tabs: queryAll('[data-file-tab]'),
    panels: queryAll('[data-file-panel]'),
    getSelected: () => selected.value,
    select: (index) => {
      selected.value = index;
    },
  });

  const { example } = host.dataset;
  const path = Object.keys(scripts).find((key) => key.endsWith(`/${example}/${example}.ts`));
  if (!path) return;
  scripts[path]?.().catch((error) => {
    // The browser also stops a script when the reader leaves the page. That is not an error.
    console.info(error);
    get('[data-load-error]').hidden = false;
  });
});
