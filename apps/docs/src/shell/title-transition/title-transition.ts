const WORDS = /[a-z]+/g;

/** The first letters of each word, so "Get" and "Getting" are equal. */
const stemsOf = (text: string) =>
  (text.toLowerCase().match(WORDS) ?? []).map((word) => word.slice(0, 3));

/** Tells if a reader sees `text` and `title` as the same thing: "Get started" and "Getting started". */
export function isLikeTitle(text: string, title: string): boolean {
  const stems = stemsOf(text);
  const titleStems = stemsOf(title);
  return stems.length > 0 && stems.every((stem) => titleStems.includes(stem));
}
