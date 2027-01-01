# How the benchmark measures the signal engines

This benchmark compares the signals of Swarupa with three other signal engines, in Node. [ADR 0011](../../docs/adr/0011-honest-benchmarks.md) has the rules for the results.

```sh
pnpm bench signals           # A full run: about 6 minutes on a quiet Apple M2
pnpm bench signals --quick   # Only checks that all cases work
```

## One measurement

1. Each engine and case has its own process.
2. The process does 500 rounds as a warm-up, without a time.
3. It then measures 500 rounds. The result of the process is their median.
4. A full run has 15 processes for each engine and case. The table shows the median of the 15 results. The JSON file has all 15 in `medians`.

The numbers have these reasons:

- **500 rounds as a warm-up:** V8 compiles the code during this time.
- **500 measured rounds:** with 100 or 200, another program changes the median of a process.
- **15 processes:** some processes are slower than others during all rounds.

Each turn measures all engines and cases one time. If another program works for a short time, it thus changes only a few processes of each case.

Before and after each case of a turn, a full run also reads how much processor time the other programs on the computer used. At the end, it prints each one that used 50% or more of one core, as the median of all turns of a case. A program that works for a short time is thus not in the list, also when it uses all cores. The names are only in the terminal, and not in the JSON file. The run does not see the work of a process in the turn in which it ends.

## Cases with two levels

In some cases, each process gets one of two times. V8 compiles the code in the background while the case runs. This ends at a different moment in each process, so the compiled code is also different. With the V8 option `--no-concurrent-recompilation`, each case below has only one level, except one.

The exception is "1 of 1,000 signals changes, 1 computed value reads all". It has one level with `--single-threaded-gc`. The cause is thus the garbage collector, which also works in the background.

The benchmark does not use these options, because a normal page or server does not.

If the levels of a case are more than 8% apart, the table shows both, as in `0.359 (0.301 or 0.360)`. The JSON file has them in `levels`. A smaller distance does not make two runs differ.

The levels do not use a turn in which the run saw another program with 50% or more of one core. Two processes that such a program made slow are thus not a level. The median and the list `medians` have all 15 processes.

`pnpm bench:compare` marks a difference with `level` when both files have the same two levels. At least two processes of each file are then at each level.

**The warm-up removes these levels.** V8 replaces the slow code later in some processes than in others. In these cases, all processes are at the low level after about 500 rounds. The table has the cases where the median of a run could differ for this reason.

| Case | Engine | Levels in the first 100 rounds, ms |
|---|---|---|
| 10,000 signals change, no reader | Swarupa | 0.05 and 0.09 |
| 10,000 signals change, no reader | Preact Signals | 0.12 and 0.17 |
| 10,000 signals change, no reader | alien-signals | 0.07 and 0.11 |
| Chain of 1,000 computed values | Swarupa | 0.07 and 0.11 |
| Read 1 computed value 100,000 times | Swarupa | 0.32 and 0.40 |
| Read 1 computed value 100,000 times | alien-signals | 0.17 and 0.24 |

**These levels stay after the warm-up.** A process keeps its level. The median of 15 processes can thus still change its level, but not often. In ten full runs on a quiet computer, this occurred in one run. It was the case "10,000 signals change, 1 effect each" of Swarupa. The table has the cases with a difference of 4% or more between the levels.

| Case | Engine | Levels after the warm-up, ms |
|---|---|---|
| Create 10,000 signals and effects | Swarupa | 0.48 and 0.52 |
| Create 10,000 signals and effects | Solid | 1.29 and 1.36 |
| Create 10,000 computed values | Swarupa | 0.69 and 0.71 |
| Create 10,000 computed values | Preact Signals | 0.61 and 0.63 |
| 10,000 signals change, 1 effect each | Swarupa | 0.30 and 0.36 |
| 10,000 signals change, 1 effect each | Preact Signals | 0.38 and 0.42 |
| 1 of 1,000 signals changes, 1 computed value reads all | Swarupa | 0.011 and 0.013 |
| Same result, 10,000 effects | Swarupa | 0.16 and 0.18 |
| Same result, 10,000 effects | alien-signals | 0.13 and 0.14 |
| An effect switches between 1,000 sources | alien-signals | 0.028 and 0.030 |

The numbers are from an Apple M2 with Node 24.22.2. Another version of V8 or of an engine can have other levels.
