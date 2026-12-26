# A benchmark run shows the programs that disturbed it

**Status:** planned. **Issue:** #74
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

A system program can make some cases slower for all libraries. Two runs then do not agree, and nothing in the output shows the cause. A full run now prints each other program that used much of the processor, with the case.

The user skipped both gates. The agent made all decisions, and the user did not approve them.

## Decisions

1. **The run reads the processor time of all processes with `ps`, only between two measurements.** The system counts this time itself. The run needs only the difference, so no search runs beside a measured time.
2. **The run reads at the start of each case, and after each turn of the libraries.** A program that starts and ends inside a case is thus visible, if it lives longer than one turn.
3. **"Much" is 50% of one core or more, as the average of a case.** A program that uses one full core during half of the rounds can change a median. A shorter use changes only some rounds, and the median ignores them.
4. **Processes with the same name count together.** A browser or a test runner divides its work between many processes.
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
- An automatic new run after a disturbance → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A full run prints each other program that used much of the processor, with the case that ran at that time. | `programs.test.ts`. By hand: a full run beside a program that uses one core during some cases names it for these cases only. | |
| The search does not change the measured times. | Two groups of full runs in turns, with and without the search. The medians of the groups agree. | |
| The recorded file has no names of programs. | The code gives the list only to the terminal. By hand: the file of a disturbed run does not have the name. | |
| The skill `/benchmark` says what to do when a program disturbed a run. | A new subagent gets a disturbed run, and its plan has the correct steps. | |
