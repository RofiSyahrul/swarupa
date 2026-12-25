/**
 * https://lit.dev/docs/ssr/server-usage has this use of the server package. The package is
 * experimental. It writes each element with a shadow root.
 */
import { render } from '@lit-labs/ssr';
import { collectResultSync } from '@lit-labs/ssr/lib/render-result.js';
import { html as template } from 'lit';
import type { Html } from '../../library.ts';
import { ClickCounter, ListRow, RowList } from './components.ts';

customElements.define('click-counter', ClickCounter);
customElements.define('list-row', ListRow);
customElements.define('row-list', RowList);

export const html: Html = {
  counters: (counts) =>
    collectResultSync(
      render(
        counts.map(
          (count) => template`<click-counter class="counter" count=${count}></click-counter>`,
        ),
      ),
    ),
  rows: (rows) => collectResultSync(render(template`<row-list .rows=${rows}></row-list>`)),
};
