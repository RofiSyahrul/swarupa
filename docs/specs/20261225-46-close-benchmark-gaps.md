# `/benchmark` works for the first and for later results

**Status:** planned. **Issue:** #46
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

The skill `/benchmark` did not cover the first results, a missing page or a benchmark that fails. The recorded commit could also disappear from `main`. Now the skill covers these cases, and a command compares two result files.

The user skipped both gates for this issue. The agent made all these decisions.

## Decisions

1. **`pnpm bench --record` is an error when `HEAD` is not on `origin/main`.** The repo permits only squash merges, which remove the commits of a branch from `main`. This adds a condition to decision 9 of [#11](./20261225-11-compare-signal-engines.md).
2. **A new version of a library gets its own pull request before the measurement.** The recorded commit then has the measured versions, and stays in `main`. The cost is one more merge by the user.
3. **`pnpm bench:compare <old> <new>` compares two files of the same benchmark.** It is not a part of `pnpm bench`, because pnpm starts that command in `benchmarks/`, where a path from the root is wrong.
4. **The code has the limits, and the skill does not repeat them.** A median differs if it changed by more than 10% of the old one, and a time also by more than 0.02 ms.
5. **A median that only one file has also differs.** A new case or library is then not hidden.
6. **A difference is a normal result, with exit code 0.** Only a wrong file is an error, also two files of the same run. Slower code is not always a defect, and the agent must explain each difference.
7. **The command also prints each change of the commit, the versions, the runtime and the computer.** These are the possible causes of a difference.
8. **Both recorded files have the same commit.** If one benchmark fails, the other file stays, and only the failed one runs again. If the correction needs a commit, both start again. A failure without a known cause gets one more run, and then the agent stops.
9. **Without old results, the skill skips that comparison. Without a page, the pull request has the text about each loss.** The recorded results do not wait for the documentation. Swarupa loses a case when another column has a lower median, also plain JavaScript.

## Out of scope

- The first recorded results → #14
- The page that shows the results → #20
- A search for the cause of a difference by the command → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The skill says what to do when no recorded results exist, and when the page does not exist. | Read the steps 4 and 6 of the skill. The plan of a new subagent has both cases. | |
| The recorded commit is in `main` after the merge, or the results identify the code in another way. | Tests in a temporary repo: a commit on `origin/main` passes, and a commit of a branch is an error. By hand: `pnpm bench --record` on this branch stops. | |
| The skill says what to do when only one benchmark recorded its results. | Read step 5 of the skill. The plan of a new subagent has this case. | |
| A command compares two result files with the limits of the skill. | Tests of `pnpm bench:compare` with small files. By hand: it compares two full runs of each benchmark. | |
| A new subagent writes a plan from the skill without a question about these points. | A new subagent plans the first run, a later run and a run where one benchmark fails. | |
