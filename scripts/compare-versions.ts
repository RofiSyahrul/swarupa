/** Compare two versions `x.y.z`, or two tags of one package, for `sort()`. It does not know prereleases. */
export const compareVersions = (a: string, b: string) =>
  a.localeCompare(b, 'en', { numeric: true });
