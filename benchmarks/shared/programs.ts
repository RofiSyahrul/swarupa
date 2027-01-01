/** Finds the other programs that use the processor during a run, because they change its times. */
import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
import { median } from './statistics.ts';

/**
 * The limit for the median of the turns. The results are medians too. If a program works during fewer
 * than half of the turns, each result is still the time of a turn without it.
 */
const MUCH = 0.5;
const LIMIT = `${MUCH * 100}% or more of one core (median of the turns)`;

/** The columns of `ps`: the pid, the parent, the time as `[[days-]hours:]minutes:seconds`, the program. */
const ROW = /^ *(\d+) +(\d+) +(?:(\d+)-)?([\d:]+(?:\.\d+)?)(?: +(.*?))? *$/;
/** The first app in a path. Its other processes are often in apps inside it. */
const APP = /\/([^/]+)\.app\//;

export interface Program {
  pid: number;
  /** The pid of the process that started it. */
  parent: number;
  /** The processor time since its start. */
  seconds: number;
  name: string;
}

interface Sources {
  /** The pid of the run. The processes that it starts are not other programs. */
  self?: number;
  read?: () => Program[];
  /** The time in ms. */
  now?: () => number;
}

interface Look {
  time: number;
  programs: Map<number, Program>;
}

interface CaseUse {
  name: string;
  /** The use of each program in each turn, as a part of one core. */
  turns: Map<string, number>[];
}

export function parsePrograms(text: string): Program[] {
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [, pid, parent, days = 0, time = '', command = ''] = ROW.exec(line) ?? [];
      if (!pid) throw new Error(`ps printed a line in an unknown form: ${line}`);
      const seconds = time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
      return {
        pid: Number(pid),
        parent: Number(parent),
        seconds: Number(days) * 86_400 + seconds,
        name: nameOf(command),
      };
    });
}

export function readPrograms(): Program[] {
  const output = execFileSync('ps', ['-axo', 'pid=,ppid=,time=,comm='], {
    encoding: 'utf8',
    // Other languages have a comma in the time.
    env: { ...process.env, LC_ALL: 'C' },
    stdio: 'pipe',
  });
  return parsePrograms(output);
}

/** macOS prints the path. The name of a program on Linux can have a slash. */
function nameOf(command: string): string {
  if (!command.startsWith('/')) return command || 'without a name';
  return APP.exec(command)?.[1] ?? basename(command);
}

/** The run, and all processes below it. */
function findOwn(self: number, programs: Program[]): Set<number> {
  const own = new Set([self]);
  // The loop also gets the pids that it adds.
  for (const pid of own) {
    for (const one of programs) if (one.parent === pid) own.add(one.pid);
  }
  return own;
}

/**
 * Call `start()` before each turn of a case, and `look()` after it. Both need some milliseconds, so
 * they cannot be a part of a measured time. Other cases can run between two turns of a case.
 */
export function watchPrograms({
  self = process.pid,
  read = readPrograms,
  now = () => performance.now(),
}: Sources = {}) {
  const cases: CaseUse[] = [];
  let current: CaseUse | undefined;
  let last: Look | undefined;
  const problems = new Map<string, string>();

  /** True if one program used much during the turn that ends now. False also if the search failed. */
  function look(): boolean {
    let programs: Program[];
    try {
      programs = read();
    } catch (error) {
      // The times are correct without the search, and a run needs many minutes.
      problems.set(current?.name ?? '', (error as Error).message.trim());
      last = undefined;
      return false;
    }
    const time = now();
    const turn = new Map<string, number>();
    if (last && current) {
      const duration = (time - last.time) / 1000;
      const own = findOwn(self, programs);
      for (const { pid, seconds, name } of programs) {
        if (own.has(pid)) continue;
        const before = last.programs.get(pid);
        // The system can give the pid of an ended process to a new one.
        const isSame = before?.name === name && before.seconds <= seconds;
        const used = isSame ? seconds - before.seconds : seconds;
        turn.set(name, (turn.get(name) ?? 0) + used / duration);
      }
      current.turns.push(turn);
    }
    last = { time, programs: new Map(programs.map((one) => [one.pid, one])) };
    return [...turn.values()].some((part) => part >= MUCH);
  }

  return {
    start(name: string) {
      last = undefined;
      current = cases.find((one) => one.name === name);
      if (!current) {
        current = { name, turns: [] };
        cases.push(current);
      }
      look();
    },
    look,
    /** The programs of each case. Only for the terminal: a recorded file is public. */
    report(): string {
      const lines = cases.flatMap(({ name, turns }) => {
        const programs = new Set(turns.flatMap((turn) => [...turn.keys()]));
        const much = [...programs]
          .map((program) => ({
            program,
            part: median(turns.map((turn) => turn.get(program) ?? 0)),
          }))
          .filter(({ part }) => part >= MUCH)
          .sort((a, b) => b.part - a.part)
          .map(({ program, part }) => `${program} ${(part * 100).toFixed(0)}%`);
        return much.length > 0 ? [`  "${name}": ${much.join(', ')}`] : [];
      });
      if (lines.length > 0) lines.unshift(`Other programs that used ${LIMIT}:`);
      if (problems.size > 0) {
        lines.push('The search for other programs is not complete in these cases:');
        for (const [name, message] of problems) lines.push(`  "${name}": ${message}`);
      }
      return lines.join('\n') || `✓ No other program used ${LIMIT} during a case`;
    },
  };
}

export type Watcher = ReturnType<typeof watchPrograms>;
