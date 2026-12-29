/** The rule for the container image of Playwright, which Dependabot does not update. */

const LOCKED = /'@playwright\/test':\n\s+specifier: .+\n\s+version: (\d+\.\d+\.\d+)/;
const IMAGE = /mcr\.microsoft\.com\/playwright:([\w.-]+)/;

/** Compares each image in the workflows, a text by file, with the version in `pnpm-lock.yaml`. */
export function checkImages(
  workflows: ReadonlyMap<string, string>,
  lockfile: string,
): { file: string; message: string }[] {
  const version = LOCKED.exec(lockfile)?.[1];
  if (!version) throw new Error('The lockfile has no version of @playwright/test');
  const images = [...workflows].flatMap(([file, text]) =>
    text.split('\n').flatMap((line, index) => {
      const tag = IMAGE.exec(line)?.[1];
      return tag ? [{ file: `${file}:${index + 1}`, tag }] : [];
    }),
  );
  if (images.length === 0) throw new Error('There is no workflow with an image of Playwright');
  return images
    .filter(({ tag }) => tag.split('-')[0] !== `v${version}`)
    .map(({ file }) => ({
      file,
      message: `the image of Playwright must have the version ${version}, as in pnpm-lock.yaml`,
    }));
}
