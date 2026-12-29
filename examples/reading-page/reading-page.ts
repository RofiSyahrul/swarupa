import { bindAttr, bindStyle, define, onVisible, readOnEvent, readVisible } from 'swarupa';

/** The part of the page that is above the window: 0 at the top, and 1 at the end. */
function readProgress() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  return distance > 0 ? scrollY / distance : 1;
}

define('reading-page', ({ get, queryAll }) => {
  const links = queryAll('nav a');
  const progress = readOnEvent(window, ['scroll', 'resize'], readProgress);
  bindStyle(get('.progress'), '--progress', () => progress.value);

  for (const [index, section] of queryAll('section').entries()) {
    const link = links[index];
    if (!link) continue;
    // Only the middle line of the window stays, so one section is in view.
    const isCurrent = readVisible(section, { margin: '-50% 0px' });
    bindAttr(link, 'aria-current', () => (isCurrent.value ? 'true' : null));
    // The bottom half of the window does not count.
    onVisible(section, () => link.classList.add('is-read'), { margin: '0px 0px -50% 0px' });
  }
});
