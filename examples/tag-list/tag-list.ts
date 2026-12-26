import { define, delegate, on } from 'swarupa';

define('tag-list', ({ get }) => {
  const list = get('ul');
  const more = get('.more');

  // One listener for all tags, also for the tags that come later.
  delegate(list, 'click', '.tag', (_event, tag) => {
    const isPressed = tag.getAttribute('aria-pressed') === 'true';
    tag.setAttribute('aria-pressed', String(!isPressed));
  });

  on(more, 'click', () => {
    list.append(get('template').content);
    more.remove();
  });
});
