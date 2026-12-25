/**
 * The elements, for the server and the page. https://lit.dev/docs/components/properties has the form
 * without decorators. https://lit.dev/docs/templates/lists recommends `repeat` for a list that
 * changes its order. https://lit.dev/docs/components/lifecycle has the listener on the document.
 */
import { html, LitElement } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { Row } from '../../data.ts';

export class ClickCounter extends LitElement {
  static override properties = { count: { type: Number } };

  declare count: number;
  #add = () => {
    this.count++;
  };

  constructor() {
    super();
    this.count = 0;
  }

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('add-all', this.#add);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('add-all', this.#add);
  }

  override render() {
    return html`<button @click=${this.#add}>Add</button> <output>${this.count}</output>`;
  }
}

export class ListRow extends LitElement {
  static override properties = { name: {}, count: { state: true } };

  declare name: string;
  declare count: number;
  #add = () => {
    this.count++;
  };

  constructor() {
    super();
    this.name = '';
    this.count = 0;
  }

  override render() {
    return html`<span class="name">${this.name}</span> <button @click=${this.#add}>Add</button> <output>${this.count}</output>`;
  }
}

export class RowList extends LitElement {
  static override properties = { rows: { attribute: false } };

  declare rows: Row[];

  constructor() {
    super();
    this.rows = [];
  }

  override render() {
    return html`<ul>${repeat(
      this.rows,
      (row) => row.id,
      (row) => html`<li><list-row class="row" name=${row.name}></list-row></li>`,
    )}</ul>`;
  }
}
