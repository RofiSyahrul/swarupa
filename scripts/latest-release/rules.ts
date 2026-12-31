/** The rule for the release that has the label "Latest" on GitHub. */
import { compareVersions } from '../compare-versions.ts';

export interface Release {
  tagName: string;
  isLatest: boolean;
  isDraft: boolean;
  isPrerelease: boolean;
}

const TAG = /^swarupa@\d+\.\d+\.\d+$/;

/** Find the release of `swarupa` with the highest version. */
export const findNewest = (releases: Release[]): Release | undefined =>
  releases
    .filter(({ tagName, isDraft, isPrerelease }) => TAG.test(tagName) && !isDraft && !isPrerelease)
    .sort((a, b) => compareVersions(a.tagName, b.tagName))
    .at(-1);
