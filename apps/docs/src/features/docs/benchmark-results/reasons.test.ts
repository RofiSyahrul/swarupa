/** The text of the page has a reason for each lost case, and no number. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readResults } from './benchmark-results.ts';

const root = join(import.meta.dirname, '../../../../../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const page = read('docs/site/more/benchmarks.md').replace(/^---\n[\s\S]*?\n---\n/, '');
const files = ['enhancers', 'signals'].map((name) => ({
  name,
  file: JSON.parse(read(`benchmarks/results/${name}.json`)),
}));

for (const { name, file } of files) {
  test(`the page has a reason for exactly the cases of ${name} that Swarupa loses`, () => {
    const section =
      page.split(/^## /m).find((part) => part.includes(`results/${name}.json)`)) ?? '';
    const rows = [...section.matchAll(/^\| (?!Case|---)(.+?) \| (.+) \|$/gm)];
    const lost = readResults(file)
      .sections.filter((section) => section.winner && section.winner !== 'swarupa')
      .flatMap(({ charts }) => charts.map((chart) => chart.name));
    assert.ok(lost.length > 0);
    assert.deepEqual(rows.map(([, one]) => one).sort(), lost.sort());
  });
}

test('the page has a number only in the name of a case', () => {
  const names = files.flatMap(({ file }) => file.cases.map((one: { name: string }) => one.name));
  const text = names.reduce((rest, one) => rest.replaceAll(one, ''), page);
  assert.deepEqual(text.match(/.*\d.*/g) ?? [], []);
});
