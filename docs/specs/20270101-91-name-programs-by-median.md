# A benchmark run names only a program that can change a median

**Status:** planned. **Issue:** #91
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#74](./20261226-74-show-disturbing-programs.md) decision 3, [#76](./20261226-76-agree-between-runs.md) decision 12, [#86](./20261226-86-spread-enhancer-rounds.md) decision 3

The report of a full run used the average of a case. A program that used all cores for ten seconds could thus be in the report, although no median changed. The maintainer then repeated a correct run. Now the report uses the median of the turns, so a short use does not count.

The user approved all decisions. The user skipped gate 2, the approval of this spec.

## Decisions

1. **The report uses the median of the use of a program over the turns of a case, and not the average.** The limit stays at 50% of one core. The results are medians too, so the report ignores the same short disturbances as the results.
2. **"Half of the turns" is 13 of 25 turns in `enhancers`, and 8 of 15 in `signals`.** With 12 of 25 disturbed turns, the median is still the time of an undisturbed round.
3. **The printed percentage is this median, and the report says so.** The form of a line stays the same.
4. **A turn without the program counts as 0% for it. A turn in which `ps` fails does not count.** The report still says that the search is not complete.
5. **Each program counts alone.** Two programs that disturb different turns can change a median together, and the report does not name them. A sum would name many small system programs.
6. **Both benchmarks use the rule from `benchmarks/shared/programs.ts`.** Each `look()` ends one turn.
7. **The recorded results stay as they are.** The measured times do not change.

## Out of scope

- A sum of different programs that disturb different turns → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A program that uses all cores for ten seconds is not in the report, also on a computer with more than 8 cores. | `programs.test.ts`, with a program that uses 16 cores in 2 of 15 turns. By hand: a full run of each benchmark beside a program that uses all cores for ten seconds. | |
| A program that uses one core during half of the turns of a case is in the report. | `programs.test.ts`, with one core in 8 of 15 and 13 of 25 turns, and not in 7 and 12. | |
| Both benchmarks use the same rule, and their READMEs describe it. | Both `main.ts` files use `watchPrograms()`. Read both READMEs and the skill `/benchmark`. | |
