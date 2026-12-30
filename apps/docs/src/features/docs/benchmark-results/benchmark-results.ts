/** Read a file of `benchmarks/results/` for its charts. Each number on the page comes from here. */

/** The result of one library. A time is in ms. `total` also has the style and the layout. */
type Result =
  { script: number; total: number } | { bytes: number } | { ms: number; levels?: number[] };

export interface ResultFile {
  date: string;
  commit: string;
  computer: { cpu: string; cores: number; memoryGB: number; os: string };
  runtime: { chrome: string } | { node: string; v8: string };
  rounds: number;
  processes?: number;
  /** The packages of each library, with their versions. */
  packages?: Record<string, string[]>;
  versions?: Record<string, string>;
  sizes?: Record<string, number>;
  cases: ({ name: string } & (
    | { libraries: Record<string, Result> }
    | { engines: Record<string, Result> }
  ))[];
}

interface Bar {
  name: string;
  isSwarupa: boolean;
  text: string;
  /** Two levels, or the time with layout. */
  detail?: string;
  /** The parts of the bar, in percent of the longest one: the value, and the layout after it. */
  width: number;
  layoutWidth: number;
}

interface Chart {
  name: string;
  bars: Bar[];
}

interface Value {
  library: string;
  value: number;
  total: number;
  text: string;
  detail?: string;
}

const PLAIN = 'plain-javascript';
const SWARUPA = 'swarupa';
const SIZE = 'Components and library, minified, with gzip';

const NAMES = new Map([
  ['alpine', 'Alpine'],
  ['catalyst', 'Catalyst'],
  ['lit', 'Lit'],
  ['petite-vue', 'petite-vue'],
  [PLAIN, 'Plain JavaScript'],
  ['stimulus', 'Stimulus'],
  [SWARUPA, 'Swarupa'],
  ['@preact/signals-core', 'Preact Signals'],
  ['alien-signals', 'alien-signals'],
  ['@solidjs/signals', 'Solid'],
]);

const numberFormat = (digits: number) =>
  new Intl.NumberFormat('en', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const WHOLE = numberFormat(0);
const PAGE_TIME = numberFormat(2);
const SIGNAL_TIME = numberFormat(3);

function readValue(library: string, result: Result): Value {
  if ('bytes' in result) {
    const { bytes } = result;
    return { library, value: bytes, total: bytes, text: `${WHOLE.format(bytes / 1024)} KB` };
  }
  if ('ms' in result) {
    const { ms, levels } = result;
    const detail = levels?.map((level) => SIGNAL_TIME.format(level)).join(' or ');
    return { library, value: ms, total: ms, text: `${SIGNAL_TIME.format(ms)} ms`, detail };
  }
  const { script, total } = result;
  const detail = `${PAGE_TIME.format(total)} with layout`;
  return { library, value: script, total, text: `${PAGE_TIME.format(script)} ms`, detail };
}

function chartOf(name: string, values: Value[]): Chart {
  const longest = Math.max(...values.map(({ total }) => total));
  return {
    name,
    bars: values
      .toSorted((a, b) => a.total - b.total || a.value - b.value)
      .map(({ library, value, total, text, detail }) => {
        const label = NAMES.get(library);
        if (!label) throw new Error(`Add the name of ${library} to benchmark-results.ts`);
        return {
          name: label,
          isSwarupa: library === SWARUPA,
          text,
          detail,
          width: (value / longest) * 100,
          layoutWidth: ((total - value) / longest) * 100,
        };
      }),
  };
}

type Winner = 'library' | 'plain' | 'swarupa';

interface Section {
  /** The section of the sizes has none. */
  winner?: Winner;
  title: string;
  charts: Chart[];
}

/** Each lower median is a loss, also by a small part, and also only with layout. */
function winnerOf(name: string, values: Value[]): Winner {
  const own = values.find(({ library }) => library === SWARUPA);
  if (!own) throw new Error(`"${name}" has no result of Swarupa`);
  const faster = values.filter(({ value, total }) => value < own.value || total < own.total);
  if (faster.some(({ library }) => library !== PLAIN)) return 'library';
  return faster.length > 0 ? 'plain' : 'swarupa';
}

/** `memory` comes after the name if the group has a case about memory. */
const GROUPS: { winner: Winner; name: string; memory: string }[] = [
  { winner: 'library', name: 'Another library is faster', memory: 'needs less memory' },
  { winner: 'plain', name: 'Only plain JavaScript is faster', memory: 'needs less memory' },
  { winner: 'swarupa', name: 'Swarupa is the fastest', memory: 'needs the least memory' },
];

function factsOf(file: ResultFile) {
  const { computer, runtime, rounds, processes, packages, versions } = file;
  const names = packages
    ? Object.values(packages).flat()
    : Object.entries(versions ?? {}).map(([name, version]) => `${name}@${version}`);
  return [
    { name: 'Date', text: file.date.slice(0, 10) },
    {
      name: 'Computer',
      text: `${computer.cpu}, ${computer.cores} cores, ${computer.memoryGB} GB, ${computer.os}`,
    },
    'chrome' in runtime
      ? { name: 'Browser', text: `Chrome ${runtime.chrome}` }
      : { name: 'Runtime', text: `Node ${runtime.node}, V8 ${runtime.v8}` },
    {
      name: 'Rounds',
      text: processes ? `${rounds} in each of ${processes} processes` : String(rounds),
    },
    { name: 'Versions', text: names.join(', ') },
  ];
}

export function readResults(file: ResultFile): {
  sections: Section[];
  /** The names of the libraries that a reader can hide. Swarupa is always visible. */
  libraries: string[];
  facts: { name: string; text: string }[];
  commit: string;
} {
  const cases = file.cases.map((one) => {
    const results = 'libraries' in one ? one.libraries : one.engines;
    const values = Object.entries(results).map(([library, result]) => readValue(library, result));
    return {
      winner: winnerOf(one.name, values),
      isMemory: Object.values(results).some((result) => 'bytes' in result),
      chart: chartOf(one.name, values),
    };
  });
  const groups: Section[] = GROUPS.map(({ winner, name, memory }) => {
    const own = cases.filter((one) => one.winner === winner);
    const title = own.some(({ isMemory }) => isMemory) ? `${name}, or ${memory}` : name;
    return {
      winner,
      title: `${title}: ${own.length} of ${cases.length} cases`,
      charts: own.map(({ chart }) => chart),
    };
  });
  const sizes = Object.entries(file.sizes ?? {}).map(([library, bytes]) => ({
    library,
    value: bytes,
    total: bytes,
    text: `${WHOLE.format(bytes)} bytes`,
  }));
  const sections: Section[] = [
    ...groups.filter(({ charts }) => charts.length > 0),
    ...(sizes.length > 0 ? [{ title: 'Size of the code', charts: [chartOf(SIZE, sizes)] }] : []),
  ];
  const libraries = sections
    .flatMap(({ charts }) => charts.flatMap(({ bars }) => bars))
    .filter(({ isSwarupa }) => !isSwarupa)
    .map(({ name }) => name);
  return {
    sections,
    libraries: [...new Set(libraries)].sort((a, b) => a.localeCompare(b, 'en')),
    facts: factsOf(file),
    commit: file.commit,
  };
}
