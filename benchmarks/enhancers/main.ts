/**
 * Compare HTML enhancers with plain JavaScript in Chrome. Prints the medians and the sizes, and
 * writes a JSON file. `README.md` has the method.
 * Usage: pnpm bench enhancers [--quick | --record]
 */
import { join } from 'node:path';
import { describeRun, readOptions, writeResults } from '../shared/command.ts';
import { watchPrograms } from '../shared/programs.ts';
import { type CaseResult, findLibraries, runCases } from './run.ts';

const options = readOptions();
const rounds = options.quick ? 1 : 25;
const watcher = options.quick ? undefined : watchPrograms();

const { date, commit, computer } = describeRun();
const { chrome, packages, sizes, results } = await runCases({
  libraries: findLibraries(join(import.meta.dirname, 'libraries')),
  rounds,
  watcher,
});

const tableOf = (unit: CaseResult['unit']) =>
  Object.fromEntries(
    results
      .filter((one) => one.unit === unit)
      .map(({ name, libraries }) => [
        name,
        Object.fromEntries(
          Object.entries(libraries).map(([library, result]) => [
            library,
            'bytes' in result
              ? (result.bytes / 1024).toFixed(0)
              : `${result.script.toFixed(2)} (${result.total.toFixed(2)})`,
          ]),
        ),
      ]),
  );

console.log(
  `Median script times in ms, and with style and layout: ${rounds} rounds (Chrome ${chrome})`,
);
console.table(tableOf('ms'));
console.log('Median JavaScript memory in KB');
console.table(tableOf('bytes'));
console.log(
  'Size in bytes: the components and the library code that they use, minified, with gzip',
);
console.table({ size: sizes });

if (watcher) console.log(watcher.report());
const file = writeResults(
  'enhancers',
  { date, commit, packages, sizes, runtime: { chrome }, computer, rounds, cases: results },
  options,
);
console.log(`✓ All libraries passed the check of each case: ${file}`);
