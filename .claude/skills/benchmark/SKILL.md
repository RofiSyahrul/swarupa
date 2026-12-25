---
name: benchmark
description: Run the benchmarks and record new results for the documentation.
disable-model-invocation: true
---

# Benchmark

[ADR 0011](../../../docs/adr/0011-honest-benchmarks.md) has the rules. Results come only from the maintainer's computer.

If `benchmarks/` does not exist, stop. Tell the user which open issue adds it.

1. **Prepare the computer.** Ask the user to connect the power, close other programs and leave the computer alone during the run. Wait for the answer.
2. **Prepare the code.** The tree has no changes, and `HEAD` is on `origin/main`. Make a branch. If a library has a newer version, update it, read its changelog for a change in the recommended code, and commit. `--record` refuses changes without a commit.
3. **Run `pnpm bench` two times.** Keep a copy of the first file, because the second run replaces it. Compare the medians. If a case differs by more than 10%, find the cause and run again. *Done when:* two runs in sequence agree.
4. **Compare with the last results.** Explain each change of more than 10%: a new version of a library, a new browser, or a change in Swarupa. Find the commit if Swarupa is slower.
5. **Run `pnpm bench --record`.** It measures again, and writes the raw results to `benchmarks/results/`. Its medians must agree with step 3 too. Change no number by hand.
6. **Read the page** with the new results. Its text must still be true, also where Swarupa loses.
7. **Open a pull request** with the changes and the explanations. Then report the cases that became faster or slower.
