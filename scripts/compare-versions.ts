/** Compare two versions, or two tags of the same package, for `sort()`. */
export const compareVersions = (a: string, b: string) =>
  a.localeCompare(b, 'en', { numeric: true });
