import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client';
import { define, on } from 'swarupa';

const MENUS = 'site-header, section-menu, footer';

/** The part of a link that moves. A link with an icon or a background names its text with `data-title`. The logo has none. */
const textOf = (link: Element) =>
  link.matches('.logo') ? undefined : (link.querySelector('[data-title]') ?? link);

/** The heading that the address opens: the one of its section, or the title of the page. */
function headingOf(page: Document, { hash }: URL): HTMLElement | null {
  const section = hash ? page.getElementById(decodeURIComponent(hash.slice(1))) : null;
  return section?.matches('h2, h3') ? section : page.querySelector('h1');
}

/** The height that the header and the bar cover now. On a low screen, they can be away. */
function coveredHeight(): number {
  const header = document.querySelector('site-header')?.getBoundingClientRect().bottom ?? 0;
  const root = getComputedStyle(document.documentElement);
  return header > 0 ? header + Number.parseFloat(root.getPropertyValue('--bar-height')) : 0;
}

/** Tells if the reader sees the element. The header can cover it, or it can be outside its menu. */
function isInView(element: Element): boolean {
  const { top, bottom, width } = element.getBoundingClientRect();
  const area = element.closest('section-menu')?.getBoundingClientRect();
  return (
    width > 0 &&
    bottom > Math.max(area?.top ?? 0, element.closest('site-header') ? 0 : coveredHeight()) &&
    top < Math.min(innerHeight, area?.bottom ?? innerHeight)
  );
}

/**
 * The links to a page. A result of the search is not there when the reader comes back. The address of
 * a link to a section of the same page changes with the address of the page.
 */
const linksTo = ({ origin, pathname }: URL) =>
  [...document.querySelectorAll<HTMLAnchorElement>('a[href]:not(dialog a, [href^="#"])')].filter(
    (link) => link.origin === origin && link.pathname === pathname,
  );

/*
 * The text of a link moves to the title of the page that it opens, or to the heading of the section.
 * When the reader goes back, the title moves to the link. Without a visible link, the title changes
 * in its place.
 */
define('title-transition', () => {
  /** The number of the selected link in `linksTo()`, for each pair of addresses. */
  const selected = new Map<string, number>();
  let undo = () => {};
  let nameNew = () => {};
  let finished = Promise.resolve();

  /** The visible text of the link from `page` to `target`. The selected link comes first, and the menus last. */
  function findText(page: URL, target: URL): Element | undefined {
    const links = linksTo(target);
    const last = links[selected.get(`${page.href} ${target.href}`) ?? -1];
    const [inMenus, inText] = [true, false].map((isMenu) =>
      links.filter((link) => (link.closest(MENUS) !== null) === isMenu),
    );
    return [...(last ? [last] : []), ...(inText ?? []), ...(inMenus ?? [])]
      .map(textOf)
      .find((text) => text && isInView(text));
  }

  /** The element gets the name of the title, because only one part of a page can have a name. */
  function giveName(element: Element | null | undefined) {
    const title = document.querySelector('h1');
    if (!title || !(element instanceof HTMLElement) || element === title) return;
    title.style.viewTransitionName = 'none';
    element.style.viewTransitionName = 'page-title';
    undo = () => {
      title.style.viewTransitionName = '';
      element.style.viewTransitionName = '';
      undo = () => {};
    };
  }

  on(document, 'astro:before-preparation', (event) => {
    const navigation = event as TransitionBeforePreparationEvent;
    const { from, sourceElement, loader } = navigation;
    undo();
    nameNew = () => {};
    navigation.loader = async () => {
      await loader();
      // A newer navigation replaced this one.
      if (navigation.signal.aborted) return;
      const { to } = navigation;
      if (navigation.direction === 'back') {
        const heading = headingOf(document, from);
        if (heading && isInView(heading)) giveName(heading);
        nameNew = () => giveName(findText(to, from));
        return;
      }
      const link = sourceElement?.closest('a');
      if (link) selected.set(`${from.href} ${to.href}`, linksTo(to).indexOf(link));
      const text = link ? textOf(link) : findText(from, to);
      if (text && isInView(text)) giveName(text);
      nameNew = () => giveName(headingOf(document, to));
    };
  });

  // The browser has the picture of the old page now.
  on(document, 'astro:before-swap', (event) => {
    undo();
    finished = (event as TransitionBeforeSwapEvent).viewTransition.finished;
  });
  on(document, 'astro:after-swap', () => {
    nameNew();
    const undoThis = undo;
    // A new navigation can start before the end of this one.
    finished.finally(() => undo === undoThis && undoThis()).catch(() => {});
  });
});
