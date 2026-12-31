import { bindAttr, bindText, define, effect, on, signal } from 'swarupa';

/** GitHub gets the quote in the address, which has a limited length. */
const MAX_LENGTH = 1000;

define(
  'quote-field',
  ({ host, get, internals }) => {
    const add = get('.add');
    const remove = get('.remove');
    const quote = signal('');
    const message = signal('');
    const article = host.closest('article');
    const report = host.closest('details');
    /** The last text that the reader selected. The click that opens the form removes the selection. */
    let selected = '';

    const readSelection = () => {
      const selection = getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) return;
      const { commonAncestorContainer: place } = selection.getRangeAt(0);
      // The reader can also select a text in this form.
      if (report?.contains(place)) return;
      // The text of the range has no line between two paragraphs.
      selected = article?.contains(place) ? selection.toString().trim() : '';
    };

    bindText(get('blockquote'), () => quote.value);
    bindText(get('.message'), () => message.value);
    bindAttr(get('.quote'), 'hidden', () => !quote.value);
    effect(() => {
      internals.setFormValue(quote.value || null);
      internals.setValidity(
        { tooLong: quote.value.length > MAX_LENGTH },
        'This quote is too long. Remove it, and select a shorter text.',
        remove,
      );
    });

    // The reader can select a text before this script runs.
    readSelection();
    on(document, 'selectionchange', readSelection);
    on(add, 'click', () => {
      message.value = selected ? '' : 'Select a text on this page first.';
      if (selected) quote.value = selected;
    });
    on(remove, 'click', () => {
      quote.value = '';
      // The button goes away, so the focus needs a new place.
      add.focus();
    });
  },
  { formAssociated: true },
);
