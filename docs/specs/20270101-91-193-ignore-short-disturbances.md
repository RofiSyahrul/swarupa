# A short disturbance changes no result and no report of a benchmark run

**Status:** implemented. **Issues:** #91, #193
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#74](./20261226-74-show-disturbing-programs.md) decision 3, [#76](./20261226-76-agree-between-runs.md) decisions 9 and 12, [#86](./20261226-86-spread-enhancer-rounds.md) decision 3

The report of a full run used the average of a case. A program that used all cores for ten seconds could thus be in the report, although no median changed. The maintainer then repeated a correct run. The same program could also make two processes slow, and `signals` showed them as a second level. Now the report uses the median of the turns, and the levels ignore the disturbed turns.

The user approved all decisions. The user skipped gate 2, the approval of this spec.

## Decisions

1. **The report uses the median of the use of a program over the turns of a case, and not the average.** The limit stays at 50% of one core. The results are medians too, so the report ignores the same short disturbances as the results.
2. **"Half of the turns" is 13 of 25 turns in `enhancers`, and 8 of 15 in `signals`.** With 12 of 25 disturbed turns, the median is still the time of an undisturbed round.
3. **The printed percentage is this median, and the report says so.** The form of a line stays the same.
4. **A turn without the program counts as 0% for it. A turn in which `ps` fails does not count.** The report still says that the search is not complete.
5. **Each program counts alone.** Two programs that disturb different turns can change a median together, and the report does not name them. A sum would name many small system programs.
6. **Both benchmarks use the rule from `benchmarks/shared/programs.ts`.** Each `look()` ends one turn.
7. **The recorded results stay as they are.** The measured times do not change.
8. **The levels of `signals` come only from the turns without a disturbance.** One program with 50% or more of one core disturbs a turn. A real level can disappear if this removes one of its only two processes, but this is rare on a quiet computer.
9. **The median and the list of the 15 times keep all turns.** The median ignores a short disturbance already. The file has no new field.
10. **A turn in which `ps` fails counts for the levels.** The report says that the search is not complete, and `/benchmark` then repeats the run.
11. **A level still needs 2 processes.** With 3, the table would hide a real level of "1 of 1,000 signals changes, 1 computed value reads all". The recorded results have 2 of 15 processes there.
12. **`pnpm bench:compare` stays the same.** It marks `level` only if the median moved to the other group, and a short disturbance does not move it.

## Fewer processes for the levels

If a run ignores turns, fewer processes are left for the levels. Random parts of the recorded results show the effect. With 9 of 15 processes, a run shows 0.6 new levels in 48 results. It loses 1.3 of the 4 real ones. Without a disturbance, nothing changes.

In the run with `yes`, the table showed six small levels that the old rule did not find. Slow processes had hidden these groups.

## Out of scope

- A sum of different programs that disturb different turns → not planned
- An exact limit on Linux, where `ps` counts only full seconds. The results come from macOS → not planned
- A mark for the disturbed processes in the file. Without it, `pnpm bench:compare` can miss the mark `level`, and the maintainer repeats a run → not planned
- The number of the ignored turns in the output → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #91: A program that uses all cores for ten seconds is not in the report, also on a computer with more than 8 cores. | `programs.test.ts`, with a program that uses 16 cores in 2 of 15 turns. By hand: a full run of each benchmark beside a program that uses all cores for ten seconds. | The tests pass, and failed with the old rule. On an Apple M2, eight `yes` processes used all cores for ten seconds in one full run of `enhancers` and in two of `signals`. No report had `yes`. |
| #91: A program that uses one core during half of the turns of a case is in the report. | `programs.test.ts`, with one core in 8 of 15 and 13 of 25 turns, and not in 7 and 12. By hand: a full run of `signals` beside one core for more than half of the run. | The tests pass. Beside one `yes` for the full run, the report had `yes` with 97% to 100% in all 13 cases. |
| #91: Both benchmarks use the same rule, and their READMEs describe it. | Both `main.ts` files use `watchPrograms()`. Read both READMEs and the skill `/benchmark`. | Both files use it, and both READMEs say "as the median of all turns of a case". A new subagent read the skill, and its plan for a disturbed run had the correct steps. |
| #193: Two processes that a short disturbance made slow do not give a second level without a warning. | `results.test.ts` and `programs.test.ts`. By hand: a full run of `signals` beside a program that uses all cores for ten seconds. | The tests pass, and failed before the change. One `yes` ran for the first two minutes of a full run, and eight for ten seconds later. In the same times, the old rule finds 12 levels that the table does not show. |
| #193: The cases with two levels in the README of `signals` still show both levels. | `results.test.ts`, with 2 of 15 processes at the high level. By hand: the new code calculates the recorded results again. | The test passes. The code gives the same 52 results, with the same 4 pairs of levels. |
