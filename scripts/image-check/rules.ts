/** The rule for the container images of Playwright, which Dependabot does not update. */

const LOCKED = /'@playwright\/test':\n\s+specifier: .+\n\s+version: (\d+\.\d+\.\d+)/;
const IMAGE = /mcr\.microsoft\.com\/playwright:([\w.-]+)/;

function lockedVersion(lockfile: string) {
  const version = LOCKED.exec(lockfile)?.[1];
  if (!version) throw new Error('A lockfile has no version of @playwright/test');
  return version;
}

/**
 * Compares each image in the workflows, a text by file, with the versions in the lockfiles. The
 * browsers of an image work only with the same version of Playwright.
 */
export function checkImages(
  workflows: ReadonlyMap<string, string>,
  lockfiles: readonly string[],
): { file: string; message: string }[] {
  const versions = lockfiles.map(lockedVersion);
  const images = [...workflows].flatMap(([file, text]) =>
    text.split('\n').flatMap((line, index) => {
      const version = IMAGE.exec(line)?.[1]?.split('-')[0]?.replace('v', '');
      return version ? [{ file: `${file}:${index + 1}`, version }] : [];
    }),
  );
  const wrong = images.filter(({ version }) => !versions.includes(version));
  const unused = versions.find((version) => !images.some((image) => image.version === version));
  // A wrong image explains a missing one, and its message has the line.
  if (unused && wrong.length === 0) {
    throw new Error(`There is no workflow with an image of Playwright ${unused}`);
  }
  return wrong.map(({ file }) => ({
    file,
    message: `the image of Playwright must have a version of the lockfiles: ${versions.join(' or ')}`,
  }));
}
