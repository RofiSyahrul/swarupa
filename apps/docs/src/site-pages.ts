/** All pages of the site. The sitemap and the social images use this list. */
import { DEMOS, DEMOS_PAGE } from '#lib/demos.ts';
import type { DocPage } from '#lib/doc-pages.ts';
import { OWN_PAGES, OWN_PAGES_INDEX } from '#lib/own-pages.ts';
import { SECTION_PAGES } from '#lib/section-pages.ts';
import type { PageInfo } from '#shell/page-shell/page-shell.ts';
import { BOOKING_RESULT } from './features/demos/booking-answer.ts';
import { MESSAGE_RESULT } from './features/examples/message-answer.ts';
import { CITIES_PAGE } from './features/landing/cities-page/cities-page.ts';
import { LANDING } from './features/landing/landing-page/landing-page.ts';
import { NOT_FOUND } from './features/not-found/not-found-page/not-found-page.ts';

/** `docs` has the pages of the documentation. */
export const sitePages = (docs: DocPage[]): PageInfo[] => [
  LANDING,
  CITIES_PAGE,
  NOT_FOUND,
  DEMOS_PAGE,
  ...DEMOS,
  BOOKING_RESULT,
  OWN_PAGES_INDEX,
  ...OWN_PAGES,
  MESSAGE_RESULT,
  ...SECTION_PAGES,
  ...docs,
];
