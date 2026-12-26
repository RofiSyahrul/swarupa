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
4. A full run has 15 processes for each engine and case. The table shows the median of the 15 results, and the JSON file has all 15 in `medians`.

Each turn measures all engines and cases one time. If another program works for a short time, it thus changes only a few processes of each case.

## Cases with two levels

In some cases, each process gets one of two times. V8 compiles the code in the background while the case runs. The moment when this ends is different in each process, and so is the compiled code. With the V8 option `--no-concurrent-recompilation`, the cases of the second table have only one level. The benchmark does not use this option, because a normal page or server does not.

**The warm-up removes these levels.** V8 replaces the slow code later in some processes than in others, and all processes are at the low level after about 500 rounds. The table has the cases where the median of a run could differ for this reason.

| Case | Engine | Levels in the first 100 rounds, ms |
|---|---|---|
| 10,000 signals change, no reader | Swarupa | 0.05 and 0.09 |
| 10,000 signals change, no reader | Preact Signals | 0.12 and 0.17 |
| 10,000 signals change, no reader | alien-signals | 0.07 and 0.11 |
| Chain of 1,000 computed values | Swarupa | 0.07 and 0.11 |
| Read 1 computed value 100,000 times | Swarupa | 0.32 and 0.40 |
| Read 1 computed value 100,000 times | alien-signals | 0.17 and 0.24 |

**These levels stay after the warm-up.** A process keeps its level. In five full runs in sequence on a quiet computer, the medians of 15 processes did not differ.

| Case | Engine | Levels after the warm-up, ms |
|---|---|---|
| Create 10,000 signals and effects | Swarupa | 0.48 and 0.51 |
| 10,000 signals change, 1 effect each | Swarupa | 0.30 and 0.36 |
| 10,000 signals change, 1 effect each | Preact Signals | 0.38 and 0.42 |
| Same result, 10,000 effects | alien-signals | 0.13 and 0.14 |

The numbers are from an Apple M2 with Node 24.22.2. Another version of V8 or of an engine can have other levels.
