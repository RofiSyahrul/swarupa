> **Superseded in part by [#91](./20270101-91-193-ignore-short-disturbances.md):** decision 9 (the levels use only the turns without a disturbance). Decision 12 (the limit is for the median of the turns, and not for the average).

# Two runs of the signals benchmark agree

**Status:** implemented. **Issue:** #76
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) decision 4, [#14](./20261225-14-record-first-benchmark-results.md) decision 4, [#74](./20261226-74-show-disturbing-programs.md) decision 2

Some medians changed between two runs, although nothing else changed. The times came from the rounds in which V8 still compiled the code. Now each process does a warm-up first, and a full run has more processes. If a case still has two levels, the results show both.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **Each process does 500 rounds as a warm-up, and the times do not include them.** V8 replaces the compiled code of a case at a different round in each process. After 500 rounds, this is complete in almost all cases.
2. **Each process then measures 500 rounds.** With 100 or 200 rounds, a short disturbance by another program changes the median of a process.
3. **A full run has 15 processes for each engine and case.** In some cases, a process keeps one of two levels during all rounds, so a warm-up does not help. The median of 15 processes changes less than the median of 5, but it can still change its level. A full run is thus longer.
4. **Each turn measures all cases, and not all processes of one case.** Another program that works for a short time then changes only a few processes of each case, and the median stays the same. In the first version, it changed a case for all engines.
5. **The benchmark itself causes no new compilation.** The sum of the seen values stays below 2^30, because V8 discards its code when an integer becomes too large. A plain loop calls the rounds, because the callback of `Array.from()` made one case slower after 500 rounds.
6. **The checks of the results include the warm-up.** The number of runs and the sum are thus from all rounds.
7. **The benchmark uses no option of V8.** `--no-concurrent-recompilation` and `--single-threaded-gc` remove the last levels, but a normal page or server does not have them.
8. **The limits of `pnpm bench:compare` stay the same.** Higher limits would hide a real change.
9. **`benchmarks/signals/README.md` explains the levels, and the skill `/benchmark` links to it.** The table and the JSON file show both levels of a case if they are more than 8% apart. A smaller distance does not make two runs differ.
10. **`pnpm bench:compare` finds a change of level, and marks it with `level`.** Both files must have the same two groups of times, with at least two processes in each. The skill accepts such a difference without a new run. A first version of the skill gave this decision to the agent, and its rule accepted code that was 11% slower.
11. **The recorded results stay as they are.** `--record` refuses a commit that is not on `main`.
12. **The search for other programs (#74) adds the parts of a case from all turns.** The limit of 50% is thus for the average of all its turns. A program that uses one core for a short time changes only a few processes, so the run does not name it.

## Out of scope

- New recorded results, and a text about each loss → #79
- The same sequence of turns for `enhancers` → #86
- The search for the programs that disturb a run, except decision 12 → #74

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says which cases have two levels, and why. | Read `benchmarks/signals/README.md`. Runs with options of V8 prove the cause. | The README has two tables of these cases. With `--no-concurrent-recompilation`, 10 to 20 processes of each case had one level, except one case. With `--single-threaded-gc` too, 40 processes of that case had one level. |
| Five full runs in sequence on a quiet computer agree in all medians, or the JSON file and the table show the levels. | `pnpm bench signals` five times, and `pnpm bench:compare` for each pair in sequence. Unit tests of the levels in the table and the file. | The second part is true. Five runs of the final measurement: 2 of 4 pairs agree in all 52 medians. In the 2 others, one median differs: 0.359 and 0.319 ms, with the mark `level`. The table shows both levels of this case in all five runs. Five earlier runs, before a small change of the sum, agreed in all medians. With the old code, both pairs of three runs differed in 1 of 52 medians. |
| The skill `/benchmark` says what to do when only a case with two levels differs. | Tests of `pnpm bench:compare` with a change of level, and with three other differences. A new subagent plans this case from the skill. | `compare.test.ts`: 4 tests of the mark. The subagent accepted a difference with `level` without a new run, and searched for the cause of a difference without it. |
