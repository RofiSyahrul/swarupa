---
name: benchmark
description: Run the benchmarks and record new results for the documentation.
disable-model-invocation: true
---

# Benchmark

[ADR 0011](../../../docs/adr/0011-honest-benchmarks.md) has the rules. Results come only from the maintainer's computer.

If `benchmarks/` does not exist, stop. Tell the user which open issue adds it.

1. **Prepare the computer.** Ask the user to connect the power, close other programs and leave the computer alone during the run. Wait for the answer.
2. **Prepare the code.** Run `git fetch origin`. Make a branch from `origin/main`. Run `pnpm install`. Install the newest Chrome.
   Look for a newer version of each library that the benchmarks compare: `pnpm outdated --filter swarupa-benchmarks`. If there is one, read its changelog for a change in the recommended code. Open a pull request with only the updates and the code that they change. Wait until the user merges it. Then start again at step 1.
   *Done when:* the tree has no changes, and `HEAD` is on `origin/main`. `--record` refuses other code, because a squash merge removes the commits of a branch.
3. **Run `pnpm bench` two times.** It writes one file for each benchmark in `.scratch/benchmarks/`. Before each new run, copy the files of the last one to `.scratch/benchmarks/first/`. The new run replaces them. Compare the runs of each benchmark:

   ```sh
   pnpm bench:compare .scratch/benchmarks/first/<name>.json .scratch/benchmarks/<name>.json
   ```

   If a median of `signals` differs, look at `medians` of this engine and case in both files. The cause is a **change of level** if both of these are true:
   - In each file, at least 3 of the 15 times are within 10% of the median in the other file.
   - The other engines agree in this case.

   [The README of the benchmark](../../../benchmarks/signals/README.md) says why a case has two levels. A new run does not help. Accept the difference, and name the case, the engine and both levels in the pull request. If the README does not have this case, add it in the same pull request.
   For each other difference, find the cause. Then run again. *Done when:* two runs in sequence agree for each benchmark, except for changes of level.
4. **Compare with the last results.** Run `pnpm bench:compare benchmarks/results/<name>.json .scratch/benchmarks/<name>.json` for each benchmark. Explain each median that differs: a new version of a library, a new browser, a change in Swarupa, or a change of level as in step 3. Find the commit if Swarupa is slower.
   If a benchmark has no file in `benchmarks/results/`, skip its comparison. The pull request then says that these are its first results.
5. **Run `pnpm bench --record`.** It measures again, and writes one file for each benchmark to `benchmarks/results/`. Change no number by hand. Compare each file with the last run of step 3. A change of level is not a failure.
   A benchmark can fail, or not agree with step 3. The command stops at the first failure, so another benchmark can have a new file, an old file or no file. Find the cause:
   - **The correction needs no commit:** keep the correct new files. Run `pnpm bench <name> --record` for each benchmark without one. After an update of Chrome, do steps 3 and 4 again for `enhancers` first.
   - **The correction needs a commit:** remove the new files. Open a pull request with only the correction. Wait until the user merges it. Then start again at step 1.
   - **You cannot find the cause:** do as for a correction without a commit, one time. If the benchmark fails again, remove the new files. Stop. Tell the user.

   To remove the new files, put `benchmarks/results/` back to its state in `HEAD`. If `HEAD` does not have the folder, delete it.
   *Done when:* each benchmark has a new file that agrees with step 3, except for changes of level, and all files have the same `commit`.
6. **Read the benchmark page** of the documentation with the new results. Its text must still be true, also where Swarupa loses. Correct it in the same pull request.
   If the page does not exist, continue without it. The pull request then has a text that explains each case that Swarupa loses. In such a case, another column of the table has a lower median. Plain JavaScript counts too.
7. **Open a pull request** with the new files and the explanations. Then report the cases that became faster or slower.
