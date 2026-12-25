/**
 * Build a page of the skill `show-this` from its source, and check it in Chromium.
 * It writes the page only if the check passes. It always writes the screenshots.
 * Usage: node .claude/skills/show-this/build-page/main.ts <main worktree>/.scratch/show-this/source/<name>.html
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { addBrand, findMainWorktree, isPageName } from './rules.ts';

const DESIGN = join(import.meta.dirname, '..', '..', '..', '..', 'docs', 'design');
const WIDTHS = [390, 1440];
const MODES = ['light', 'dark'] as const;

const worktrees = execFileSync('git', ['worktree', 'list', '--porcelain'], {
  cwd: import.meta.dirname,
  encoding: 'utf8',
});
const folder = join(findMainWorktree(worktrees), '.scratch', 'show-this');

function readArguments(): { source: string; name: string } {
  const [path, ...others] = process.argv.slice(2);
  if (!path || others.length > 0) throw new Error('Give the path of one source file');
  const source = resolve(path);
  const name = basename(source, '.html');
  if (dirname(source) !== join(folder, 'source')) {
    throw new Error(`The source must be in ${join(folder, 'source')}`);
  }
  if (!source.endsWith('.html') || !isPageName(name)) {
    throw new Error(
      `${basename(source)}: the name must be <YYYYMMDD>-<issue>-<slug>.html or <YYYYMMDD>-<slug>.html, and the slug needs 2 to 5 words`,
    );
  }
  return { source, name };
}

/** Open the page at each width and in each color mode. The result has each broken rule one time. */
async function findProblems(file: string, name: string): Promise<Set<string>> {
  const problems = new Set<string>();
  const url = pathToFileURL(file).href;
  const browser = await chromium.launch();
  try {
    for (const width of WIDTHS) {
      for (const colorScheme of MODES) {
        const page = await browser.newPage({
          viewport: { width, height: 900 },
          colorScheme,
          offline: true,
        });
        page.on('request', (request) => {
          if (request.url() !== url && !request.url().startsWith('data:')) {
            problems.add(`the page loads ${request.url()}`);
          }
        });
        page.on('pageerror', (error) => problems.add(`the page has an error: ${error.message}`));
        await page.goto(url);
        // Strings, because the types of this script do not have the DOM.
        await page.evaluate('document.fonts.ready.then(() => {})');
        const extra = await page.evaluate<number>(
          'document.documentElement.scrollWidth - document.documentElement.clientWidth',
        );
        if (extra > 0) problems.add(`at ${width} px, the page is ${extra} px too wide`);
        const screenshot = join(folder, 'screenshots', `${name}-${width}-${colorScheme}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });
        console.log(screenshot);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return problems;
}

const { source, name } = readArguments();
const html = addBrand(
  readFileSync(source, 'utf8'),
  readFileSync(join(DESIGN, 'tokens.css'), 'utf8'),
  (path) => readFileSync(join(DESIGN, path)),
);

mkdirSync(join(folder, 'screenshots'), { recursive: true });
const draftFolder = mkdtempSync(join(folder, 'draft-'));
try {
  const draft = join(draftFolder, `${name}.html`);
  writeFileSync(draft, html);
  const problems = await findProblems(draft, name);
  for (const problem of problems) console.error(`${name}: ${problem}`);
  if (problems.size > 0) {
    process.exitCode = 1;
  } else {
    const page = join(folder, `${name}.html`);
    renameSync(draft, page);
    console.log(`✓ ${page}`);
  }
} finally {
  rmSync(draftFolder, { recursive: true });
}
