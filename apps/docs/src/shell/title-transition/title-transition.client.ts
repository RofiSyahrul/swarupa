import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client';
import { define, on } from 'swarupa';
import { isLikeTitle } from './title-transition.shared.ts';

const isInView = (element: Element) => {
  const { top, bottom, width } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < innerHeight;
};

/** The part of a link that has the title of its page. */
function titlePartOf(link: Element | null | undefined, title: string): HTMLElement | undefined {
  const part = link?.querySelector<HTMLElement>('[data-title]') ?? (link as HTMLElement | null);
  return part && isLikeTitle(part.textContent ?? '', title) && isInView(part) ? part : undefined;
}

/** The first visible link in the content to the page at `path` that has its title. */
function findTitlePart(path: string, title: string): HTMLElement | undefined {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('main a[href]')) {
    const part = link.pathname === path ? titlePartOf(link, title) : undefined;
    if (part) return part;
  }
  return undefined;
}

/*
 * The text of a link moves to the title of the page that it opens. When the reader goes back,
 * the title moves to the link. Without such a link, the old title changes into the new one.
 */
define('title-transition', () => {
  let undo = () => {};
  let goBack = () => {};
  let finished = Promise.resolve();

  /** The link gets the name of the title, because only one part of a page can have a name. */
  function nameLink(part: HTMLElement) {
    const title = document.querySelector('h1');
    if (title) title.style.viewTransitionName = 'none';
    part.style.viewTransitionName = 'page-title';
    undo = () => {
      if (title) title.style.viewTransitionName = '';
      part.style.viewTransitionName = '';
    };
  }

  on(document, 'astro:before-preparation', (event) => {
    const navigation = event as TransitionBeforePreparationEvent;
    const { from, to, sourceElement, loader } = navigation;
    const isTraverse = navigation.navigationType === 'traverse';
    undo();
    goBack = () => {};
    navigation.loader = async () => {
      await loader();
      // A newer navigation replaced this one.
      if (navigation.signal.aborted) return;
      const oldTitle = document.querySelector('h1')?.textContent ?? '';
      const newTitle = navigation.newDocument.querySelector('h1')?.textContent ?? '';
      const part = isTraverse
        ? findTitlePart(to.pathname, newTitle)
        : titlePartOf(sourceElement?.closest('a'), newTitle);
      if (part) {
        nameLink(part);
      } else if (isTraverse) {
        goBack = () => {
          const link = findTitlePart(from.pathname, oldTitle);
          if (link) nameLink(link);
        };
      }
    };
  });

  // The browser has the picture of the old page now.
  on(document, 'astro:before-swap', (event) => {
    undo();
    finished = (event as TransitionBeforeSwapEvent).viewTransition.finished;
  });
  on(document, 'astro:after-swap', () => {
    goBack();
    const undoThis = undo;
    // A new navigation can start before the end of this one.
    finished.finally(() => undo === undoThis && undoThis()).catch(() => {});
  });
});
