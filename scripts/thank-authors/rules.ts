/** The rule for the names of the authors in a changelog. */

/** The start of a version. */
const VERSION = /^(?=## )/m;

/** The start of a line from `@changesets/changelog-github`: the links, and then the thanks. */
const THANKS =
  /^-((?: \[[^\]]*\]\([^)]*\))*) Thanks (\[@.+?\]\([^)]*\)(?:, \[@.+?\]\([^)]*\))*)! -/gm;

function thankInVersion(version: string): string {
  const authors = new Set<string>();
  const lines = version.replace(THANKS, (_, links: string, names: string) => {
    for (const name of names.split(', ')) authors.add(name);
    return links ? `-${links} -` : '-';
  });
  if (authors.size === 0) return version;
  const end = version.slice(version.trimEnd().length);
  return `${lines.trimEnd()}\n\nThanks to ${[...authors].join(', ')}!${end}`;
}

/** Move the thanks of each line to one line at the end of its version. */
export const thankOnce = (changelog: string) =>
  changelog.split(VERSION).map(thankInVersion).join('');
