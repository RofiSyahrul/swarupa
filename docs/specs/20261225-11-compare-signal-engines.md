> **Superseded in part by [#49](./20261225-49-start-components-faster.md), [#50](./20261225-50-move-one-row.md), [#52](./20261225-52-run-reader-directly.md) and [#76](./20261226-76-agree-between-runs.md):** "Out of scope", the line about a faster Swarupa. Many components start faster. One row moves without the others. A reader of many signals runs faster. Decision 4: each engine and case has 15 processes, and each one does a warm-up.

# The benchmark compares the signals of Swarupa with three other engines

**Status:** implemented. **Issue:** #11
**ADRs:** [0004](../adr/0004-own-signals.md), [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#1](./20261224-1-import-library.md) decision 4

The benchmark compares the signals only with Preact Signals, and prints only a table. It now also has alien-signals and Solid. It checks the results of all engines, and writes a JSON file.

## Decisions

1. **Solid is `@solidjs/signals` 2.x, the signal engine in Solid 2.** In Node, `solid-js` loads its server build, and effects never run there.
2. **Each engine has one small adapter, and all engines share the cases.** The adapter uses the code that the documentation of the engine recommends, with a link to it.
3. **Each engine and case has its own process.** An early case can thus not change the speed of a later one.
4. **A full run measures each engine and case in five processes, and the engines take turns.** The result is the median of the five medians. The JSON file has all five.
5. **There are 13 cases, and the command reports a loss as a normal result.** Swarupa loses at least the chain, the diamond, "same result" and the reads of one computed value.
6. **Equal results are an equal sum of the seen values and an equal number of runs.** The number of runs also finds an engine that does no work.
7. **Different results stop the command with an error, and it writes no file.** The error names the case and the result of each engine.
8. **`pnpm bench` writes `.scratch/benchmarks/signals.json`, which Git ignores.** Only `pnpm bench --record` writes `benchmarks/results/signals.json`.
9. **`--record` is an error when `benchmarks/` or `packages/swarupa/` has uncommitted changes.** The file has the commit of Swarupa, so the commit must have the measured code. A change of `pnpm-lock.yaml` is also an error. The command permits changes in `benchmarks/results/`.
10. **`pnpm bench --quick` uses one process and few rounds.** It writes `signals-quick.json`, so that it keeps the file of the last full run. `--quick` with `--record` is an error.
11. **CI runs `pnpm bench --quick` as a step of the job `check`.** It is not a part of `pnpm check`, so that this command stays fast.
12. **The JSON file has no name of the computer or the user.** The repo is public.
13. **This issue records no results.** #14 does this with the final API.

## Design

The code is in `benchmarks/signals/`. #12 can add its own folder next to it.

| File | Content |
|---|---|
| `main.ts` | Reads the options, starts the processes, prints the table and writes the file. |
| `processes.ts` | Starts `measure.ts` in a new process, and reads its result. |
| `measure.ts` | Measures one case of one engine. |
| `cases.ts` | The 13 cases. |
| `engine.ts`, `engines.ts` | The functions that an adapter must have, and the list of the adapters. |
| `engines/<name>.ts` | The adapter of one engine. |
| `results.ts` | The median, and the check of the results. |

```json
{
  "date": "2027-01-04T09:00:00.000Z",
  "commit": "<hash>",
  "versions": { "swarupa": "0.0.0", "alien-signals": "3.2.1" },
  "runtime": { "node": "24.22.2", "v8": "<version>" },
  "computer": { "cpu": "<model>", "cores": 10, "memoryGB": 32, "os": "<name and version>" },
  "processes": 5,
  "rounds": 100,
  "cases": [{ "name": "<case>", "engines": { "swarupa": { "ms": 0.24, "medians": [0.24] } } }]
}
```

## Out of scope

- The recorded results, and a text that explains each loss → #14
- The benchmark in Chrome → #12
- The page that shows the results → #20
- A faster Swarupa in the cases that it loses → not planned
- Solid 1.x → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each library runs in its own process. | A test: two measurements have different process ids, and neither is the id of the test. | `processes.test.ts`: "each measurement has its own process". |
| The benchmark checks that all libraries calculate the same results. | Unit tests of the check: equal, a different sum, a different number of runs. By hand: a defect in one adapter makes the command fail, without a new file. | `results.test.ts`: 4 tests of the check. `processes.test.ts` compares each engine with numbers that a person calculated. With a defect in the adapter of Solid, the command named "Stop 10,000 effects" and the 4 results, and wrote no file. |
| The cases include the ones that Swarupa loses. | The JSON file of a full run has at least one case where Swarupa is not the fastest. | A full run on an Apple M2: Swarupa was not the fastest in 7 of 13 cases. The largest loss was "Same result, 10,000 effects", 46 times slower than Solid. |
| The output is a JSON file with the versions and the computer. | A full run writes the file. It has the four versions, the commit and the computer, and no name of the computer or the user. | `pnpm bench --record` wrote the file, with the 4 versions, the commit of `HEAD` and the computer. A search for the name of the computer and of the user found nothing. With a change in an adapter or in `pnpm-lock.yaml`, the command refused. |
| CI runs a short version, and does not judge the times. | The step is green on the pull request. No code compares a time with a limit. | [Green](https://github.com/RofiSyahrul/swarupa/actions/runs/51690575854): "All engines calculated the same results", after 11 seconds. The code only sorts the times and prints them. |
