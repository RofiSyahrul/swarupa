import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

declare global {
  interface Window {
    /** The parts of the page that each transition animated. */
    transitions: Promise<string[]>[];
  }
}

const openGuests = (page: Page) => openExample(page, '/guide/lists', 'guest-list', 'Guest list');

/** Remember the parts of the page that each transition animates. */
const recordTransitions = (page: Page) =>
  page.addInitScript(() => {
    window.transitions = [];
    const start = document.startViewTransition;
    if (!start) return;
    document.startViewTransition = (...parameters) => {
      const transition = start.apply(document, parameters);
      const parts = transition.ready.then(
        () =>
          document.getAnimations().flatMap(({ effect }) => {
            const { pseudoElement } = effect as KeyframeEffect;
            return pseudoElement?.startsWith('::view-transition') ? [pseudoElement] : [];
          }),
        // A newer transition replaced it.
        () => [],
      );
      window.transitions.push(parts);
      return transition;
    };
  });

const readTransitions = (page: Page) => page.evaluate(() => Promise.all(window.transitions));

test('a row leaves with an animation, and only the rows move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await recordTransitions(page);
  const example = await openGuests(page);
  const names = example.getByRole('listitem').locator('.name');
  await expect(names).toHaveText(['Luffy', 'Nami', 'Zoro']);
  await example.getByRole('button', { name: 'Remove Nami' }).click();
  await expect(names).toHaveText(['Luffy', 'Zoro']);
  await expect(example.getByRole('list', { name: 'Guests' })).toBeFocused();
  const [parts = []] = await readTransitions(page);
  expect(parts).toContain('::view-transition-old(guest-2)');
  expect(parts).not.toContain('::view-transition-new(guest-2)');
  expect(parts).toContain('::view-transition-group(guest-3)');
  expect(parts.filter((part) => !/\((guest-\d|root)\)$/.test(part))).toEqual([]);

  // The row returns while it leaves.
  await page.evaluate(() => {
    const find = (name: string) =>
      document.querySelector<HTMLButtonElement>(`guest-list ${name}`)?.click();
    find('[aria-label="Remove Luffy"]');
    find('.reset');
  });
  await expect(names).toHaveText(['Luffy', 'Nami', 'Zoro']);
});

test('no animation starts for a user who prefers less motion', async ({ page }) => {
  await recordTransitions(page);
  const example = await openGuests(page);
  await example.getByRole('button', { name: 'Remove Nami' }).click();
  await expect(example.getByRole('listitem').locator('.name')).toHaveText(['Luffy', 'Zoro']);
  await expect(example.getByRole('list', { name: 'Guests' })).toBeFocused();
  expect(await readTransitions(page)).toEqual([]);
});

test('the list is correct in a browser without view transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    Object.defineProperty(Document.prototype, 'startViewTransition', { value: undefined });
  });
  const example = await openGuests(page);
  const names = example.getByRole('listitem').locator('.name');
  await example.getByRole('button', { name: 'Remove Nami' }).click();
  await expect(names).toHaveText(['Luffy', 'Zoro']);
  await example.getByRole('button', { name: 'Show all guests' }).click();
  await expect(names).toHaveText(['Luffy', 'Nami', 'Zoro']);
});
