# Benchmarks show the cases that Swarupa loses

We compare Swarupa with two groups, in separate tables. The first has HTML enhancers: Alpine, Stimulus, petite-vue, Catalyst and Lit. The second has signal engines: Preact Signals, alien-signals and Solid. A library that solves a different problem, such as htmx, is not in the comparison.

- The published numbers come from one named computer. A runner in the cloud has too much noise, so CI only checks that the benchmarks run.
- The raw results are in the repo, with the versions of the libraries, the browser and the computer. The documentation reads this file. Nobody types a number into a page.
- Each library uses the code that its own documentation recommends. The code of all libraries is public, so other people can correct it.
- The page shows all cases, including the ones that Swarupa loses.
