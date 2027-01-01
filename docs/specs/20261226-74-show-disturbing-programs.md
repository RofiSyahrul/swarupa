> **Superseded in part by [#76](./20261226-76-agree-between-runs.md), [#86](./20261226-86-spread-enhancer-rounds.md) and [#91](./20270101-91-name-programs-by-median.md):** decision 2 (each turn measures all cases, in `signals` since #76 and in `enhancers` since #86. The run thus adds the parts of a case, and does not name a program that uses one core for a short time), and decision 3 (since #91, the limit is for the median of the turns, and not for the average).

# A benchmark run shows the programs that disturbed it

**Status:** implemented. **Issue:** #74
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

A system program can make some cases slower for all libraries. Two runs then do not agree, and nothing in the output shows the cause. A full run now prints each other program that used much of the processor, with the case.

The user skipped both gates. The agent made all decisions, and the user did not approve them.

## Decisions

1. **The run reads the processor time of all processes with `ps`, only between two measurements.** The system counts this time itself. The run needs only the difference, so no search runs beside a measured time.
2. **The run reads at the start of each case, and after each turn of the libraries.** A program that starts and ends inside a case is thus visible, if it lives longer than one turn.
3. **"Much" is 50% of one core or more, as the average of a case.** A program that uses one full core during half of the rounds can change a median. A shorter use changes only some rounds, and the median ignores them.
4. **Processes with the same name count together.** A browser or a test runner divides its work between many processes. On macOS, all processes of an app have the name of the app.
5. **The processes that the run started do not count.** The run finds them by their parents, so a second Chrome of the user does count.
6. **The list comes after the results, and a run without such a program says so.** The maintainer then knows that the search worked.
7. **No file has the list, also not in `.scratch/`.** The names go only to the terminal, so a recorded file cannot have them.
8. **A quick run does not search.** Its times are not useful.
9. **If `ps` fails, the run continues and prints the reason.** A computer without `ps` can still run the benchmarks.
10. **In `/benchmark`, a run with a disturbed case does not count.** Two disturbed runs can agree and still be wrong. The maintainer ends an own program, and waits for a system program. After three disturbed runs, the skill stops and asks the user.

## Out of scope

- A program that lives shorter than one turn → not planned
- The work of the system itself, such as `kernel_task`, which `ps` does not show → not planned
- The use of the disk, the memory or the graphics processor → not planned
- An automatic new run after a disturbance, or a `--record` that refuses a disturbed run → not planned
- The list after a run that fails → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A full run prints each other program that used much of the processor, with the case that ran at that time. | `programs.test.ts`. By hand: a full run beside a program that uses one core during some cases names it for these cases only. | The 13 tests pass. A full run of `signals` ran beside `yes` for 8 seconds. It printed "1 change starts 10,000 effects": yes 98%, and `yes` with 100% for the next two cases. The other ten cases had no line. In full runs, the search also found the real Chrome of another benchmark, and Spotlight. |
| The search does not change the measured times. | Two groups of runs in turns, with and without the search. All medians agree by the limits of `bench:compare`, and the typical change is below 1%. | All 206 medians agree. The typical change is -0.72% for `signals` and -0.08% for `enhancers`. The method is below. |
| The recorded file has no names of programs. | The code gives the list only to the terminal. By hand: the file of a disturbed run does not have the name. | The JSON file of the run beside `yes` has no name of a program. Its keys are the same as before. `--record` writes the same object, but it refuses a branch, so nobody tested it here. |
| The skill `/benchmark` says what to do when a program disturbed a run. | A new subagent gets a disturbed run, and its plan has the correct steps. | The run did not count, although its medians agreed. The plan asked the user to end `node`, waited for `mobileassetd`, and ran only `enhancers` again. After three disturbed records, it removed the new files and stopped. Its questions made three sentences clearer. |

**The two groups.** For each case, a short run with the search and one without it followed each other. The first one changed each time. Eight blocks gave 40 rounds of `enhancers`, and 40 processes of each engine, for each group. No run was excluded. Blocks of the same group differ more: up to 6 of 52 medians, and 10 of 154.

**Two earlier attempts gave no answer.** They compared complete runs, but other work used the processor during most of them. Two complete runs of `enhancers` in a quiet time, one from each group, agreed in all 154 medians. The second attempt excluded runs with a limit that was too low, because the pages of the benchmark also give work to system programs.
