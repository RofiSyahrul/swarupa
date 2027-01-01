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

   The command marks some differences with `level`. The same code then got one of two times, as [the README of `signals`](../../../benchmarks/signals/README.md) explains. Do not search for another cause, and do not run again for it. Name the case, the engine and both medians in the pull request of step 7.
   If the README does not have this case, add it in the same pull request. Edit the README only after step 5, because `--record` refuses a change in `benchmarks/`.
   For a difference in `enhancers`, first read "Slow rounds" below.
   For each other difference, find the cause. Then run again. A disturbed run does not count (see "A disturbed run"). The runs before and after it are then in sequence. *Done when:* two runs in sequence agree for each benchmark, except for differences with the mark `level`, and no program disturbed them.
4. **Compare with the last results.** Run `pnpm bench:compare benchmarks/results/<name>.json .scratch/benchmarks/<name>.json` for each benchmark. Explain each median that differs. Possible causes are a new version of a library, a new browser, a change in Swarupa or the benchmark, and a change of level. Find the commit if Swarupa is slower.
   If a benchmark has no file in `benchmarks/results/`, skip its comparison. The pull request then says that these are its first results.
5. **Run `pnpm bench --record`.** It measures again, and writes one file for each benchmark to `benchmarks/results/`. Change no number by hand. Compare each file with the last run of step 3. A difference with the mark `level` is not a failure.
   A benchmark can fail, or not agree with step 3. A program can also disturb it. The command stops at the first failure, so another benchmark can have a new file, an old file or no file. Find the cause:
   - **Slow rounds of `enhancers`:** do as "Slow rounds" below says.
   - **The correction needs no commit:** keep the correct new files. Run `pnpm bench <name> --record` for each benchmark without one. After an update of Chrome, do steps 3 and 4 again for `enhancers` first.
   - **The correction needs a commit:** remove the new files. Open a pull request with only the correction. Wait until the user merges it. Then start again at step 1.
   - **You cannot find the cause:** do as for a correction without a commit, one time. If the benchmark fails again, remove the new files. Stop. Tell the user.

   To remove the new files, put `benchmarks/results/` back to its state in `HEAD`. If `HEAD` does not have the folder, delete it.
   *Done when:* each benchmark has a new file that agrees with step 3, except for the mark `level`, no program disturbed its run, and all files have the same `commit`.
6. **Read [the benchmark page](../../../docs/site/more/benchmarks.md) and [the comparison](../../../docs/site/more/comparison.md)** with the new results. Their text must still be true. Correct it in the same pull request.
   The site reads the numbers from the files, so type no number into the text. `pnpm check` fails if a lost case has no reason, or if a case with a reason is not lost. It cannot check if a reason is still correct, or a sentence such as "it needs the least memory".
   Then run `pnpm test:affected`, because the build of the site also reads the files. CI does the full run.
7. **Open a pull request** with the new files and the explanations. Then report the cases that became faster or slower.

## Slow rounds

The computer can make rounds of `enhancers` slow without another program. [The README of `enhancers`](../../../benchmarks/enhancers/README.md#slow-rounds) describes both kinds. Compare the `rounds` in the two JSON files. A run has slow rounds if one of these is true:

- All libraries are slow in the same turns, and many of their medians are higher.
- Plain JavaScript in "Remove 1,000 components" has a higher median, and the other libraries are normal in the same turns.

Such a run does not count, and its cause needs no search. Run `pnpm bench enhancers` again, with `--record` in step 5. Ignore its other differences too. In step 3, `first/` has only the file of a run that counts.

After three such runs in total, of both kinds together, stop. In step 5, remove all new files first. Tell the user which kind it was. The user decides what to do.

## A disturbed run

Before its last line, each full run prints the other programs that used 50% or more of one core, with the case. This use is the median of all turns of the case. Such a run is disturbed: its times can be wrong, also when it agrees with another run. The terminal is the only place with this list, so read it before the next command.

1. **Find what the program is.**
   - **A program of the user, or work of another agent:** ask the user to end it. Wait for the answer.
   - **A system program,** such as `mobileassetd` or `corespotlightd`: let it finish its work. Look at its use with `top -l 2 -o cpu -n 10`, in the second list. Continue when it stays below 50% for one minute.
2. **Run the disturbed benchmark again:** `pnpm bench <name>`, with `--record` in step 5. In step 3, copy a file to `first/` only if no program disturbed its run.
3. **After three disturbed runs of one benchmark, stop.** In step 5, remove all new files first. Give the user the programs and the cases. The user decides what to do.

If the run says that its search is not complete, correct the cause and run again.

Keep the names of the programs in the chat. The files, commits and pull requests are public. They can say only that another program disturbed a run.
