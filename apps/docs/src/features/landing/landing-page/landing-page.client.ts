import { define, on, onCleanup, onVisible } from 'swarupa';

const TIMING = {
  duration: 640,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  fill: 'backwards',
} as const;
/** The time in milliseconds between two parts that come at the same moment. */
const STEP = 60;

/*
 * Each part below the first screen appears one time, when the reader scrolls to it. It does not move:
 * a link that moves between the press and the release of the mouse button gets no `click`.
 */
define('landing-page', ({ queryAll }) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const parts = queryAll('[data-reveal]');
  /** The animations that keep a part invisible. No style of the page does this. */
  const waiting = new Map<Element, Animation>();
  let together = 0;

  // Before the next frame, the router puts back the scroll position of the page.
  const frame = requestAnimationFrame(() => {
    for (const part of parts) {
      if (part.getBoundingClientRect().top < innerHeight) continue;
      // The part stays in its place, so a link to a heading in it scrolls to the correct position.
      waiting.set(part, part.animate({ opacity: [0, 0] }, { fill: 'forwards' }));
    }
  });
  for (const part of parts) {
    onVisible(part, () => {
      const hidden = waiting.get(part);
      if (!hidden) return;
      waiting.delete(part);
      hidden.cancel();
      part.animate({ opacity: [0, 1] }, { ...TIMING, delay: STEP * together });
      together += 1;
      queueMicrotask(() => {
        together = 0;
      });
    });
  }

  const showAll = () => {
    for (const hidden of waiting.values()) hidden.cancel();
    waiting.clear();
  };
  on(window, 'beforeprint', showAll);
  onCleanup(() => {
    cancelAnimationFrame(frame);
    showAll();
  });
});
