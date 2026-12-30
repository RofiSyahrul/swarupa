/** The page shows the recorded results. The expected numbers come directly from the files. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, open, test } from './site.ts';

interface Result {
  script?: number;
  total?: number;
  bytes?: number;
  ms?: number;
}

/** The names in the files that are different on the page. Upper case does not count. */
const NAMES = new Map([
  ['plain-javascript', 'Plain JavaScript'],
  ['@preact/signals-core', 'Preact Signals'],
  ['@solidjs/signals', 'Solid'],
]);

const read = (name: string) =>
  JSON.parse(
    readFileSync(join(import.meta.dirname, `../../../benchmarks/results/${name}.json`), 'utf8'),
  );

/** The numbers that the page must show for a result, without their units. */
const numbersOf = ({ script, total, bytes, ms }: Result): string[] => {
  if (script !== undefined && total !== undefined) return [script.toFixed(2), total.toFixed(2)];
  return [ms === undefined ? Math.round((bytes ?? 0) / 1024).toString() : ms.toFixed(3)];
};

for (const name of ['enhancers', 'signals']) {
  test(`the page shows each result of ${name}, with the losses first`, async ({ page }) => {
    await open(page, '/more/benchmarks');
    const file = read(name);
    const results = page.locator(`[data-results="${name}"]`);

    for (const one of file.cases) {
      const table = results.getByRole('table', { name: one.name, exact: true });
      const all: [string, Result][] = Object.entries(one.libraries ?? one.engines);
      await expect(table.locator('tbody').getByRole('row')).toHaveCount(all.length);
      for (const [library, result] of all) {
        const row = table.getByRole('row', { name: NAMES.get(library) ?? library });
        const text = (await row.getByRole('cell').innerText()).replaceAll(',', '');
        const expected = numbersOf(result);
        // Two levels of a time come after it.
        const numbers = (text.match(/[\d.]+/g) ?? []).slice(0, expected.length);
        expect(numbers, `${one.name}, ${library}`).toEqual(expected);
      }
    }

    const titles = await results.getByRole('heading', { level: 3 }).allInnerTexts();
    const first = (start: string) => titles.findIndex((title) => title.startsWith(start));
    expect(first('Another library')).toBe(0);
    expect(first('Swarupa is')).toBeGreaterThan(first('Only plain JavaScript'));
    const counts = titles.flatMap((title) => /: (\d+) of/.exec(title)?.[1] ?? []).map(Number);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(file.cases.length);

    const facts = await results.locator('dl').innerText();
    for (const fact of [file.date.slice(0, 10), file.computer.cpu, file.commit.slice(0, 7)]) {
      expect(facts).toContain(fact);
    }
    for (const version of Object.values(file.runtime)) expect(facts).toContain(version);
  });
}

test('the page shows the size of the code of each library', async ({ page }) => {
  await open(page, '/more/benchmarks');
  const text = await page.getByRole('table', { name: /minified, with gzip/ }).innerText();
  for (const size of Object.values<number>(read('enhancers').sizes)) {
    expect(text.replaceAll(',', '')).toContain(`${size} bytes`);
  }
});

test('the reader selects the libraries, and Swarupa stays', async ({ page }) => {
  await open(page, '/more/benchmarks');
  const results = page.locator('[data-results="enhancers"]');
  const others = page.locator('[data-results="signals"]');
  const table = results.getByRole('table', { name: 'Start 1,000 components', exact: true });
  const rows = table.locator('tbody').getByRole('row');
  const count = Object.keys(read('enhancers').cases[0].libraries).length;
  await expect(rows).toHaveCount(count);

  const group = results.getByRole('group', { name: 'Compare Swarupa with' });
  for (const box of await group.getByRole('checkbox').all()) {
    await expect(box).toBeChecked();
    await box.uncheck();
  }
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Swarupa');
  await group.getByRole('checkbox', { name: 'Alpine' }).check();
  await expect(rows).toHaveCount(2);
  await expect(results.getByRole('row', { name: 'Lit', exact: true })).toHaveCount(0);
  await expect(others.getByRole('row', { name: 'Solid' })).not.toHaveCount(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all libraries are visible, and the checkboxes are not', async ({ page }) => {
    await page.goto('/more/benchmarks');
    const results = page.locator('[data-results="enhancers"]');
    await expect(results.getByRole('checkbox')).toHaveCount(0);
    const table = results.getByRole('table', { name: 'Start 1,000 components', exact: true });
    const count = Object.keys(read('enhancers').cases[0].libraries).length;
    await expect(table.locator('tbody').getByRole('row')).toHaveCount(count);
  });
});
