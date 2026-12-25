/** The rules for the pages of the skill `show-this`. `page.md` explains them. */

const PAGE_NAME = /^\d{8}-(?:\d+-)*[a-z][a-z0-9]*(?:-[a-z0-9]+){1,4}$/;
const FIRST_WORKTREE = /^worktree (.+)$/m;
const FONT_URL = /url\("([^"]+\.woff2)"\)/g;
const BRAND_LINK = '<link rel="stylesheet" href="tokens.css">';

/** The name has no extension: `20270104-8-add-bind`. */
export function isPageName(name: string): boolean {
  return PAGE_NAME.test(name);
}

/** The path of the main worktree, from the output of `git worktree list --porcelain`. */
export function findMainWorktree(list: string): string {
  const path = FIRST_WORKTREE.exec(list)?.[1];
  if (!path) throw new Error('git lists no worktree');
  return path;
}

/** Put `tokens.css` and its fonts in the page. `readFont` gets the path that `tokens.css` has. */
export function addBrand(
  source: string,
  tokens: string,
  readFont: (path: string) => Buffer,
): string {
  if (!source.includes(BRAND_LINK)) throw new Error(`The source needs this line: ${BRAND_LINK}`);
  const css = tokens.replace(
    FONT_URL,
    (_, path: string) => `url("data:font/woff2;base64,${readFont(path).toString('base64')}")`,
  );
  return source.replace(BRAND_LINK, () => `<style>${css}</style>`);
}
