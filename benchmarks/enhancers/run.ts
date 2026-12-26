/** The runner: it opens a new page in Chrome for each round of each case and library. */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { type Browser, chromium } from '@playwright/test';
import type { Watcher } from '../shared/programs.ts';
import { median, takeTurns } from '../shared/statistics.ts';
import { bundle, measureSize } from './bundle.ts';
import { type Case, cases } from './cases.ts';
import { counts, makeRows } from './data.ts';
import { loadHtml } from './html.ts';
import type { Page, Times } from './page.ts';

declare global {
  var benchmark: Page;
}

/** The growth of the JavaScript memory. */
interface Memory {
  bytes: number;
}

type Round = Times | Memory;

/** Playwright puts this before the message of an error in the page, and the stack after it. */
const CALL = /^page\.evaluate: (Error: )?/;
const STACK = /\n +at [\s\S]*/;

/** The medians of the rounds, and all rounds. */
type LibraryResult = Round & { rounds: Round[] };

export interface CaseResult {
  name: string;
  unit: Case['unit'];
  libraries: Record<string, LibraryResult>;
}

interface RunOptions {
  /** The folder of each library, by its name. */
  libraries: Record<string, string>;
  rounds: number;
  /** The names of the cases. Without it, all cases. */
  names?: string[];
  /** Looks for other programs between the measurements. */
  watcher?: Watcher | undefined;
}

// A page is cross-origin isolated only with https. No request goes to the network.
const ORIGIN = 'https://benchmark.test';

/** The clock of an isolated page has steps of 5 µs, not 100 µs. */
const ISOLATED = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

const documentOf = (body: string) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Benchmark</title>
<script type="module" src="/code.js"></script>
<main>${body}</main>`;

/** Each folder is a library. */
export const findLibraries = (folder: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => [name, join(folder, name)]),
  );

async function load(folder: string) {
  const [html, code, size] = await Promise.all([
    loadHtml(folder),
    bundle(folder),
    measureSize(folder),
  ]);
  return {
    ...code,
    size,
    html: { counters: documentOf(html.counters(counts)), rows: documentOf(html.rows(makeRows(0))) },
  };
}

type Loaded = Awaited<ReturnType<typeof load>>;

async function measure(browser: Browser, library: Loaded, name: string, one: Case): Promise<Round> {
  const context = await browser.newContext();
  const errors: string[] = [];
  try {
    const page = await context.newPage();
    page.on('pageerror', ({ message }) => errors.push(message));
    // petite-vue and Stimulus catch an error, and write it to the console.
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.route(`${ORIGIN}/**`, (route) =>
      route.fulfill(
        new URL(route.request().url()).pathname === '/code.js'
          ? { contentType: 'text/javascript', body: library.code, headers: ISOLATED }
          : { contentType: 'text/html', body: library.html[one.html], headers: ISOLATED },
      ),
    );
    const session = await context.newCDPSession(page);
    const usedMemory = async () => {
      await session.send('HeapProfiler.collectGarbage');
      return (await session.send('Runtime.getHeapUsage')).usedSize;
    };

    await page.goto(ORIGIN);
    // Only code from the developer tools can use this function.
    await session.send('Runtime.evaluate', {
      expression: 'globalThis.listenersOf = getEventListeners; undefined',
      includeCommandLineAPI: true,
    });
    await page.evaluate((name) => benchmark.prepare(name), name);
    const before = await usedMemory();
    let round: Round;
    if (one.unit === 'bytes') {
      await page.evaluate(() => benchmark.run());
      round = { bytes: (await usedMemory()) - before };
      await page.evaluate(() => benchmark.use());
    } else {
      // In one call, so that a library has no time for late work.
      round = await page.evaluate(async () => {
        const times = await benchmark.run();
        await benchmark.use();
        return times;
      });
    }
    // An error can also come from a later task.
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 20)));
    if (errors.length > 0) throw new Error('The page has an error');
    return round;
  } catch (error) {
    // The errors of the page are often the reason of a failed check.
    const message = (error as Error).message.replace(CALL, '').replace(STACK, '');
    throw new Error([message, ...errors].join('\n'), { cause: error });
  } finally {
    await context.close();
  }
}

/** All rounds of a case have the same numbers. */
function summarize(rounds: Round[]): LibraryResult {
  const numbers = rounds.map((round): Record<string, number> => ({ ...round }));
  const medians = Object.keys(numbers[0] ?? {}).map((key) => [
    key,
    median(numbers.map((round) => round[key] ?? Number.NaN)),
  ]);
  return { ...(Object.fromEntries(medians) as Round), rounds };
}

export async function runCases({
  libraries,
  rounds,
  names = Object.keys(cases),
  watcher,
}: RunOptions) {
  const loaded = new Map<string, Loaded>();
  for (const [name, folder] of Object.entries(libraries)) loaded.set(name, await load(folder));
  const selected = names.map((name) => {
    const one = cases[name];
    if (!one) throw new Error(`There is no case "${name}"`);
    return { name, one, byLibrary: new Map([...loaded.keys()].map((key) => [key, [] as Round[]])) };
  });

  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    // Each turn measures all cases, so that a program that disturbs the run for a short time changes
    // only a few rounds of each case.
    for (let turn = 0; turn < rounds; turn++) {
      for (const { name, one, byLibrary } of selected) {
        watcher?.start(name);
        for (const library of takeTurns([...loaded.keys()], turn)) {
          try {
            const round = await measure(browser, loaded.get(library) as Loaded, name, one);
            byLibrary.get(library)?.push(round);
          } catch (error) {
            throw new Error(`${library}, "${name}": ${(error as Error).message}`, { cause: error });
          }
        }
        watcher?.look();
      }
    }
    const results = selected.map(({ name, one, byLibrary }): CaseResult => {
      const summaries = [...byLibrary].map(([library, all]) => [library, summarize(all)] as const);
      return { name, unit: one.unit, libraries: Object.fromEntries(summaries) };
    });
    const packages = Object.fromEntries([...loaded].map(([key, one]) => [key, one.packages]));
    const sizes = Object.fromEntries([...loaded].map(([key, one]) => [key, one.size]));
    return { chrome: browser.version(), packages, sizes, results };
  } finally {
    await browser.close();
  }
}
