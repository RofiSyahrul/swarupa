/**
 * Compare the medians of two result files of the same benchmark. A difference is a normal result,
 * and not an error.
 * Usage: pnpm bench:compare <old> <new>
 */
import { readFileSync } from 'node:fs';

/** A median differs if it changed by more than this part of the old one. */
const PART = 0.1;
/** A time must also change by more than this, because the clock is not exact. */
const MS = 0.02;

type Medians = Record<string, unknown>;

interface Results {
  cases: { name: string; engines?: Record<string, Medians>; libraries?: Record<string, Medians> }[];
  [key: string]: unknown;
}

interface Median {
  case: string;
  library: string;
  unit: string;
  value: number;
}

function read(file: string): Results {
  const text = readFileSync(file, 'utf8');
  let results: Partial<Results> | null = null;
  try {
    results = JSON.parse(text);
  } catch {
    // The error below is the same as for JSON without cases.
  }
  if (!Array.isArray(results?.cases)) throw new Error(`${file} is not a result file`);
  return results as Results;
}

/** Each median by a key that is equal in both files. */
const mediansOf = ({ cases }: Results) =>
  new Map<string, Median>(
    cases.flatMap(({ name, engines, libraries }) =>
      Object.entries(engines ?? libraries ?? {}).flatMap(([library, medians]) =>
        Object.entries(medians).flatMap(([unit, value]) =>
          typeof value === 'number'
            ? [[JSON.stringify([name, library, unit]), { case: name, library, unit, value }]]
            : [],
        ),
      ),
    ),
  );

function differs(unit: string, old: number, now: number): boolean {
  const change = Math.abs(now - old);
  return change > Math.abs(old) * PART && (unit === 'bytes' || change > MS);
}

/** Each value of the object by its path, such as `computer.cpu`. */
const flatten = (value: unknown, path = ''): [string, unknown][] =>
  typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, one]) => flatten(one, path ? `${path}.${key}` : key))
    : [[path, value]];

/** The changes that can explain a difference. */
function findCauses(old: Results, now: Results): string[] {
  const conditionsOf = ({ cases, date, ...conditions }: Results) => new Map(flatten(conditions));
  const before = conditionsOf(old);
  const after = conditionsOf(now);
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((path) => before.get(path) !== after.get(path))
    .map((path) => `${path}: ${before.get(path) ?? 'nothing'} → ${after.get(path) ?? 'nothing'}`);
}

const files = process.argv.slice(2);
const [oldFile, newFile] = files;
if (!oldFile || !newFile || files.length > 2) {
  throw new Error('Usage: pnpm bench:compare <old> <new>');
}

const oldResults = read(oldFile);
const newResults = read(newFile);
const oldMedians = mediansOf(oldResults);
const newMedians = mediansOf(newResults);
if (![...oldMedians.keys()].some((key) => newMedians.has(key))) {
  throw new Error(`${oldFile} and ${newFile} have no median in common`);
}

const all = new Map([...oldMedians, ...newMedians]);
const rows = [...all].flatMap(([key, { case: name, library, unit }]) => {
  const old = oldMedians.get(key)?.value;
  const now = newMedians.get(key)?.value;
  const row = { case: name, library, median: unit };
  const format = (value: number) => value.toFixed(unit === 'bytes' ? 0 : 3);
  if (old === undefined || now === undefined) {
    return [{ ...row, change: `only in the ${old === undefined ? 'new' : 'old'} file` }];
  }
  if (!differs(unit, old, now)) return [];
  const percent = ((now - old) / Math.abs(old)) * 100;
  const change = `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`;
  return [{ ...row, old: format(old), new: format(now), change }];
});

const causes = findCauses(oldResults, newResults);
if (causes.length > 0) console.log(['Other changes:', ...causes].join('\n  '));
if (rows.length > 0) {
  console.table(rows, ['case', 'library', 'median', 'old', 'new', 'change']);
  console.log(`${rows.length} of ${all.size} medians ${rows.length === 1 ? 'differs' : 'differ'}`);
} else {
  console.log(`✓ All ${all.size} medians agree`);
}
