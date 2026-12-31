# Effects cost nothing when a computed value keeps its result

**Status:** planned. **Issue:** #53
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0016](../adr/0016-stable-api.md)

When a source of a computed value changed, each effect of this value waited for the batch and was checked. This was also true when the result stayed the same. Now one waiting job asks for the new result first. If the result is the same, the job ends, and the number of effects does not matter.

The user approved decisions 1 to 5 on 2026-12-30, and decisions 6 to 9 on 2026-12-31.

## Decisions

1. **Only one waiting effect asks a computed value for its new result.** This applies if two or more effects follow the value. If the result is the same, the others are not checked.
2. **The sequence of the effects can change.** An effect that reads an unchanged computed value and a changed signal can run later in the same batch. In rare cases, an inner effect runs one time more before its outer effect stops it. A test protects the common case, where the outer effect runs first. ADR 0016 does not promise the sequence.
3. **Effects that started before the last computed value that reads the same source are still checked one by one.** Without this limit, an inner effect can run before its outer one, and read a value that is gone.
4. **Effects run less often in two cases where the result is the same.** An effect that changes the source of a computed value that it read does not always run again. A computed value that keeps the same error does not start its effects again.
5. **The readers of a source are in a circle.** The first and the last link then need no special code, which saves bytes and time.
6. **The library can use almost all of its 5,120 bytes.** The prototype for this spec has 5,108. The next feature must save bytes first, or change ADR 0008.
7. **The limit of 5% for the other cases stays strict.** "Create 10,000 computed values" is near it, because a computed value has more fields. If full runs show more than 5%, the work stops, and the user decides.
8. **The effects of one computed value run inside one waiting job.** An error that stops the batch is reported one time. The effects that did not run wait for the next batch.
9. **The changeset is a `patch`.** It names the speed and the possible change of the sequence.

## Design

1. A computed value knows its `tail`: the place in the circle after which all readers are effects.
2. A change tells the readers before the tail, as before. For two or more effects in the tail, it adds one job to the batch. The job knows the result that these effects have.
3. The job checks the effects in their sequence, until one of them asks for the new result. An effect that does not need the value anymore thus starts no calculation.
4. If the new result is the known one, the job ends. If not, it checks the other effects.
5. The job checks only links that are older than itself. An effect that adds a link in each run thus cannot make the job endless. Its next run waits for the next batch, where the limits for endless loops count it.
6. If an error stops the job, the effects after the current one go into the waiting list one by one, as before.

**Three limits.** They cost time or change a case without a promise. No effect that follows a running value keeps an old result.

- Code outside an effect can read a different result before the batch, and the result can then change back. The job then checks all effects one time.
- The effects before the last computed value stay before the tail when that computed value stops.
- No signal reports a change to a computed value that stopped. Before, the check for another source could find such a change by chance. Now this check does not always occur.

**The fields of a computed value.** Each field makes "Create 10,000 computed values" slower. One field thus has the full state of a value, and an error is a kind of result. The known results are in one `Map`, and only while a job waits.

## Out of scope

- A new record of the benchmarks: the user runs `/benchmark` after the merge → not planned
- The same speed for the effects before the last computed value (decision 3) → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| When the result stays the same, the time does not grow with the number of effects. A test shows this without a measurement of time. | New unit test: it counts the comparisons for 10 and for 1,000 effects. The numbers are equal. | |
| A computed value still calculates only when code reads it. An effect that does not need it anymore does not start its calculation. | The existing tests of this behavior, and a new one with two or more effects. | |
| Tests cover an effect that starts between a change and its batch, an effect that changes its own source, an effect that stops another one, and an error that stops the batch. | One new unit test for each. The last one also counts the reports. Another test has the sequence of an outer and an inner effect. | |
| The limits for endless loops do not change. | The existing tests, and a new one: several effects of one computed value change its source in each run. | |
| The case is a win, and the rules are true. The spec has all 13 cases and the size before and after, from full runs on the same computer. No check judges the time. | `pnpm bench signals` two times on `main` and two times on the branch, with each version in both folders. `pnpm size` on both. 100,000 random programs run on both, and no effect keeps an old value. | |
| If no design agrees with the rules, the issue closes with a text that says why. | Applies only if the full runs break a rule. | |
