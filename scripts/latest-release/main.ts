/**
 * Give the label "Latest" on GitHub to the newest release of `swarupa`.
 * With `--dry-run`, only print this release. It needs `gh` with a login or `GH_TOKEN`.
 * Usage: node scripts/latest-release/main.ts [--dry-run]
 */
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { findNewest } from './rules.ts';

const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' });

const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });

const fields = 'tagName,isLatest,isDraft,isPrerelease';
// Without a limit, `gh` gives only the 30 newest releases.
const newest = findNewest(JSON.parse(gh('release', 'list', '--limit', '1000', '--json', fields)));
if (!newest) throw new Error('GitHub has no release of swarupa');

if (newest.isLatest) {
  console.log(`✓ ${newest.tagName} has the label "Latest" already`);
} else if (values['dry-run']) {
  console.log(`${newest.tagName} would get the label "Latest"`);
} else {
  gh('release', 'edit', newest.tagName, '--latest');
  console.log(`✓ ${newest.tagName} has the label "Latest" now`);
}
