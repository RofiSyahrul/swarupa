---
name: benchmark
description: Run the benchmarks and record new results for the documentation.
disable-model-invocation: true
---

# Benchmark

[ADR 0011](../../../docs/adr/0011-honest-benchmarks.md) has the rules. Results come only from the maintainer's computer.

If `benchmarks/` does not exist, stop. Tell the user which open issue adds it.

1. **Prepare the computer.** Ask the user to connect the power, close other programs and leave the computer alone during the run. Wait for the answer.
2. **Prepare the code.** Run `git fetch origin`. Make a branch from `origin/main`, and run `pnpm install`. Install the newest Chrome.
   Look for a newer version of each library that the benchmarks compare: `pnpm outdated --filter swarupa-benchmarks`. If there is one, read its changelog for a change in the recommended code. Open a pull request with only the updates, and wait until the user merges it. Then start this step again.
   *Done when:* the tree has no changes, and `HEAD` is on `origin/main`. `--record` refuses other code, because a squash merge removes the commits of a branch.
3. **Run `pnpm bench` two times.** It writes one file for each benchmark in `.scratch/benchmarks/`. Copy the first files to `.scratch/benchmarks/first/`, because the second run replaces them. Compare the runs of each benchmark:

   ```sh
   pnpm bench:compare .scratch/benchmarks/first/<name>.json .scratch/benchmarks/<name>.json
   ```

   If a median differs, find the cause and run again. *Done when:* two runs in sequence agree for each benchmark.
4. **Compare with the last results.** Run `pnpm bench:compare benchmarks/results/<name>.json .scratch/benchmarks/<name>.json` for each benchmark. Explain each median that differs: a new version of a library, a new browser, or a change in Swarupa. Find the commit if Swarupa is slower.
   If a benchmark has no file in `benchmarks/results/`, skip its comparison. The pull request then says that these are its first results.
5. **Run `pnpm bench --record`.** It measures again, and writes one file for each benchmark to `benchmarks/results/`. Change no number by hand. Compare each file with the second run of step 3.
   A benchmark can fail, or not agree with step 3. The command stops at the first failure, so the others can have a new file or an old one. Find the cause, and then:
   - **The correction needs no commit:** keep the correct new files. Run `pnpm bench <name> --record` for each other benchmark. After an update of Chrome, do steps 3 and 4 again for `enhancers` first.
   - **The correction needs a commit:** put `benchmarks/results/` back to its state in `HEAD`. Open a pull request with only the correction, and wait until the user merges it. Then start again at step 2.
   - **You cannot find the cause:** put `benchmarks/results/` back to its state in `HEAD`. Stop, and tell the user.

   *Done when:* each benchmark has a new file that agrees with step 3, and all files have the same `commit`.
6. **Read the benchmark page** of the documentation with the new results. Its text must still be true, also where Swarupa loses.
   If the page does not exist, continue without it. The pull request then has a text that explains each case that Swarupa loses.
7. **Open a pull request** with the new files and the explanations. Then report the cases that became faster or slower.
