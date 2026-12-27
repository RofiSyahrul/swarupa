export interface PageInfo {
  title: string;
  description: string;
  /** The address of the page on the site, without parameters. */
  path: string;
  /** The text of the social image, if it is not the title. */
  headline?: string;
  /** A search engine does not show the page, and the sitemap does not have it. */
  isHidden?: boolean;
}

/** The part of the address of a social image between `/social/` and `.png`. */
export const socialSlug = (path: string): string => path.slice(1) || 'index';

export function metaOf({ title, path, site }: Pick<PageInfo, 'title' | 'path'> & { site: URL }) {
  return {
    title: title.startsWith('Swarupa') ? title : `${title} | Swarupa`,
    url: new URL(path, site).href,
    image: new URL(`/social/${socialSlug(path)}.png`, site).href,
  };
}
