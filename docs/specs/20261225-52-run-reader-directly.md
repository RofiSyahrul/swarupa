# A reader runs directly after a signal that it read changes

**Status:** planned. **Issue:** #52
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [#11](./20261225-11-compare-signal-engines.md) "Out of scope", the line about a faster Swarupa

When 1 of 1,000 signals changes, a computed value that reads all of them first compares each one with its old value. Now it compares the changed signal first. It thus knows with one comparison that it must run.

The user skipped both gates for this issue. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **A reader keeps the link of the first signal that changed after its last run, and compares this one first.** If the value is different, the reader runs. If it is the same, the reader compares all its sources, as before.
2. **A reader does this only if its last run read no computed value.** A computed value can stop the effect that asks it, or put a signal back to its old value. If the reader compares a later signal first, it runs when it must not.
3. **The rule is for the full reader, and not for the place of the signal in the sequence.** A reader that reads 1,000 signals and then a computed value is thus not faster. The place needs work at each read.
4. **One field, `nextCheck`, has the link and the other states of the next check.** It replaces `mustRun`. A version with two new fields made the start of 10,000 effects about 23% slower.
5. **No test proves that the comparison is first.** Effects and computed values behave the same, so only the time shows it. The tests protect the behavior.
6. **The line in #11 changes only for this case.** Each other loss needs its own issue.

## Out of scope

- The effects of a computed value that keeps its result → #53
- The other cases for the goal of 7 wins → #54
- The recorded results of the benchmark → #14

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| An effect or a computed value still does not run when a signal changes and gets its old value again. | Unit tests: a signal gets its old value from other code, for an effect and for a computed value, and from a computed value that the effect read earlier. | |
| A reader still asks its computed values in the sequence of the reads. It does not calculate one that it does not need. | Unit tests: a computed value that the effect read before the signal can still stop the effect. A computed value that the next run does not read does not calculate. | |
| The case is a win, and the rules of the issue are true. The spec has all 13 cases and the size before and after, from full runs on the same computer. No check judges the time. | `pnpm bench signals` two times on `origin/main` and two times on the branch, and `pnpm size` on both. | |
