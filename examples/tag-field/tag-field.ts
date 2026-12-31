import { bindAttr, bindText, define, each, effect, on, signal } from 'swarupa';

define(
  'tag-field',
  ({ get, queryAll, internals }) => {
    const input = get('input');
    const fromServer = queryAll('.tag').map((tag) => tag.textContent ?? '');
    const tags = signal(fromServer);

    effect(() => {
      internals.setFormValue(tags.value.join(','));
      // The browser shows the text next to the input, if the form has no tag.
      internals.setValidity({ valueMissing: tags.value.length === 0 }, 'Add a tag.', input);
    });

    each(
      get('ul'),
      () => tags.value,
      (tag) => tag,
      ({ get }, tag) => {
        const button = get('button');
        bindText(get('.tag'), () => tag.value);
        bindAttr(button, 'aria-label', () => `Remove ${tag.value}`);
        on(button, 'click', () => {
          tags.value = tags.value.filter((other) => other !== tag.value);
          // The button goes away, so the focus needs a new place.
          input.focus();
        });
      },
    );

    const add = () => {
      // The form sends one text with a comma between the tags, so a tag has none.
      const tag = input.value.replaceAll(',', '').trim();
      if (tag) tags.value = [...new Set([...tags.value, tag])];
      input.value = '';
      input.focus();
    };
    on(get('.add'), 'click', add);
    on(input, 'keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      // Without this, the Enter key sends the form.
      event.preventDefault();
      add();
    });
    on(document, 'reset', (event) => {
      if (event.target === internals.form && !event.defaultPrevented) tags.value = fromServer;
    });
  },
  { formAssociated: true },
);

define('book-form', ({ get }) => {
  const form = get('form');
  const sent = signal('');
  bindText(get('output'), () => sent.value);
  // The browser sends this event only if all fields are correct.
  on(form, 'submit', (event) => {
    event.preventDefault();
    sent.value = `The form sends: tags=${new FormData(form).get('tags')}`;
  });
});
