/** The scripts of a project, and the path of their markup. */
export interface Pair {
  scripts: string | string[];
  markup: string;
}

/** The field of `package.json` that the command reads. */
export interface PackageSettings {
  'swarupa-lint': { selectors: Pair[] };
}
