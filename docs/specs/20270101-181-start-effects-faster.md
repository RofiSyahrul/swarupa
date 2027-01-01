# Effects start faster after a change

**Status:** planned. **Issue:** #181
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md)

Swarupa won 5 or 6 of the 13 cases of the signals benchmark, and the goal is 7. [#54](./20270101-54-win-seven-signal-cases.md) found five small changes that win 7 cases together. This issue puts them in the library.

The user approved decisions 1 to 8 on 2027-01-01. Decision 8 came during the build, after the review.

## Decisions

1. **The library gets the five changes of #54, with its two small rewrites.** The ideas A and B of #54 stay out, because they win no case and need more bytes than the limit permits.
2. **An effect does not follow what code of a different scope reads directly in it.** On `main`, it does. One variable now has the owner and the reader, and most of the speed comes from this. `untracked()` and the cleanups of an effect already work in this way.
3. **Only this spec describes the difference.** No public function leads to it in a real browser. A test shows that no error occurs, but no test says if the effect follows the read.
4. **The proof of the speed has two full runs of `main` and two of the new code.** Each version runs one time in each of two folders, because the folder alone can change a time by 5%. If another program disturbs a run, we repeat it. This spec then says so.
5. **Random programs compare the new code with `main`.** They do not include the difference of decision 2. More programs include it, and look only for a crash.
6. **The public API and the ADRs stay the same.** The changeset is a `patch`, and names only the speed.
7. **The recorded results stay the same until the user runs `/benchmark` after the merge.**
8. **An effect still waits if its microtask cannot start.** This can occur when a signal changes near the limit of the call stack. On `main`, the effect then never runs again. The random programs do not include this case.

## Design

1. A number, the mode, says what the current code does. With 0, `flush()` can interrupt it. With 1, it is work, and `flush()` is an error. With 2, it is also the work of an effect or a computed value, and the current owner follows what it reads.
2. The waiting effects are in a circle. Each one has the next one, and the batch removes this connection before the effect runs. An effect that waited thus keeps no other effect in memory.
3. A run calls the function that removes old links only if there are some.
4. An effect notes the changed link itself, and not in a function that a computed value shares.
5. A batch uses `runWith()` to set the owner, as other work does.

The two cases of decision 2 are:

- A cleanup reads a signal when its scope stops directly in an effect.
- An `IntersectionObserver` of a test answers in an effect, and a function of `onVisible()` then reads a signal.

## Out of scope

- New recorded results: the user runs `/benchmark` after the merge → not planned
- A new algorithm for chains and diamonds → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Swarupa wins at least 7 of the 13 cases, in two full runs in sequence. | The two runs of the new code (decision 4). A win is a time of at most 0.95 of the fastest other engine. | |
| No case is more than 5% slower than before. | The median of the 30 processes of each version, from the runs of decision 4. | |
| The size stays below the limit of ADR 0008. | `pnpm size` | |
| Effects and computed values behave the same, except for decisions 2 and 8. | `pnpm check`, `pnpm test:browser` and `pnpm test:package` pass. 100,000 random programs give the same runs, values, errors and sequence (decision 5). `pnpm bench enhancers` ends with equal results of all libraries. A new test in `flush.test.ts` covers decision 8. | |
| An effect which waited can leave the memory after its batch. | New test in `signals.test.ts`. It fails if a batch does not remove the connection to the next effect. | |
| A computed value can follow a chain that is as long as before. | New test in `signals.test.ts` with a first read of 1,000 values. A script also finds the longest chain of both versions. | |
| No error occurs when an `IntersectionObserver` of a test answers in an effect. | New test in `visible.test.ts`. It fails with the defect of the first prototype of #54. | |
| The public API does not change. | `pnpm api` | |
