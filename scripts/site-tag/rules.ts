/** The rules for a Git tag that deploys the site. */

const TAG = /^swarupa-docs@(\d+\.\d+\.\d+)$/;
const NEWEST_ENTRY = /^## (.+)$/m;

export interface SiteTag {
  tag: string;
  commit: string;
  /** The version in the package file of the commit. */
  version: string;
  changelog: string;
  /** The runs of the workflow `Check` for the push of the commit to `main`. */
  checks: { status: string; conclusion: string | null }[];
  /** The tags of the site on GitHub, with their commits. */
  tags: Map<string, string>;
  /** Says that the tag must be on GitHub already. */
  isPushed: boolean;
  /** Says if the commit contains another one. */
  contains: (commit: string) => boolean;
}

function checkProblems({ commit, checks }: SiteTag): string[] {
  if (checks.length === 0) return [`The workflow Check has no run for ${commit} on main`];
  if (checks.some(({ status }) => status !== 'completed'))
    return [`The workflow Check for ${commit} is not complete. Run this again when it is green`];
  return checks
    .filter(({ conclusion }) => conclusion !== 'success')
    .map(({ conclusion }) => `The workflow Check for ${commit} has the result "${conclusion}"`);
}

const compareVersions = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });

function tagProblems({ tag, commit, tags, isPushed, contains }: SiteTag): string[] {
  const problems: string[] = [];
  const sorted = [...tags.keys()].filter((name) => TAG.test(name)).sort(compareVersions);
  const newest = sorted.at(-1);
  if (newest && compareVersions(newest, tag) > 0)
    problems.push(`The site has a newer tag: ${newest}`);
  const current = tags.get(tag);
  if (isPushed && !current) problems.push(`GitHub does not have ${tag}`);
  if (current && current !== commit)
    problems.push(`On GitHub, ${tag} is the commit ${current}, not ${commit}`);
  const before = sorted.findLast((name) => compareVersions(name, tag) < 0);
  if (before && !contains(tags.get(before) ?? ''))
    problems.push(`${commit} does not contain ${before}, the tag before it`);
  return problems;
}

/** Say why the tag must not deploy the site. */
export function findProblems(site: SiteTag): string[] {
  const version = TAG.exec(site.tag)?.[1];
  if (!version) return [`"${site.tag}" is not a tag such as swarupa-docs@1.0.0`];
  const problems: string[] = [];
  if (site.version !== version)
    problems.push(`apps/docs/package.json has the version ${site.version}, not ${version}`);
  const entry = NEWEST_ENTRY.exec(site.changelog)?.[1] ?? 'missing';
  if (entry !== version)
    problems.push(`The newest entry of apps/docs/CHANGELOG.md is ${entry}, not ${version}`);
  return [...problems, ...checkProblems(site), ...tagProblems(site)];
}
