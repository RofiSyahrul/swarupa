# Two runs of the signals benchmark agree

**Status:** planned. **Issue:** #76
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) decision 4, [#14](./20261225-14-record-first-benchmark-results.md) decision 4

Some medians changed between two runs, although nothing else changed. The times came from the rounds in which V8 still compiled the code. Now each process does a warm-up first, and a full run has more processes.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **Each process does 500 rounds as a warm-up, and the times do not include them.** V8 replaces the compiled code of a case at a different round in each process. After 500 rounds, this is complete in almost all cases.
2. **Each process then measures 500 rounds.** With 100 or 200 rounds, a short disturbance by another program changes the median of a process.
3. **A full run has 15 processes for each engine and case.** In some cases, a process keeps one of two levels during all rounds, so a warm-up does not help. The median of 15 processes changes less than the median of 5. A full run is thus longer.
4. **Each turn measures all cases, and not all processes of one case.** Another program that works for a short time then changes only a few processes of each case, and the median stays the same. In the first version, it changed a case for all engines.
5. **The benchmark itself causes no new compilation.** The sum of the seen values stays below 2^30, because V8 discards its code when an integer becomes too large. A plain loop calls the rounds, because the callback of `Array.from()` made one case slower after 500 rounds.
6. **The checks of the results include the warm-up.** The number of runs and the sum are thus from all rounds.
7. **The benchmark uses no option of V8.** `--no-concurrent-recompilation` and `--single-threaded-gc` remove the last levels, but a normal page or server does not have them.
8. **The limits of `pnpm bench:compare` stay the same.** Higher limits would hide a real change.
9. **`benchmarks/signals/README.md` explains the levels, and the skill `/benchmark` links to it.** The JSON file has the median of each process, so a reader can see the levels.
10. **`pnpm bench:compare` finds a change of level, and marks it with `level`.** Both files must have the same two groups of times, with at least two processes in each. The skill accepts such a difference without a new run. A first version of the skill gave this decision to the agent, and its rule accepted code that was 11% slower.
11. **The recorded results stay as they are.** `--record` refuses a commit that is not on `main`.

## Out of scope

- New recorded results, and a text about each loss → #79
- The same sequence of turns for `enhancers` → #86
- The programs that disturb a run → #74

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says which cases have two levels, and why. | Read `benchmarks/signals/README.md`. A trace of V8 and the times of each round prove the cause. | |
| Five full runs in sequence on a quiet computer agree in all medians, or the JSON file and the table show the levels. | `pnpm bench signals` five times, and `pnpm bench:compare` for each pair in sequence. | |
| The skill `/benchmark` says what to do when only a case with two levels differs. | Tests of `pnpm bench:compare` with a change of level, and with three other differences. A new subagent plans this case from the skill. | |
