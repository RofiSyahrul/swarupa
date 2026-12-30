---
order: 30
---

# Benchmarks

These benchmarks compare Swarupa with other libraries and with plain JavaScript. They show all cases, and the ones that Swarupa loses come first.

There are two comparisons, because the libraries do different work:

- **HTML enhancers** add behavior to HTML from the server, as Swarupa does.
- **Signal engines** have only signals. The comparison uses only the signals of Swarupa.

The page of the [comparison](comparison.md) says which library is the better choice for your project. Speed is only one part of that.

## How to read the results

- **A short bar is better.** The shortest bar is at the top of each case.
- **The first part of a bar is the time of the script.** The second part is the time of the style and the layout after it. The browser does this work for each library.
- **You can select the libraries.** On the site, each comparison has checkboxes for them. The titles and the length of the bars always count all libraries.
- **The bar of Swarupa is brown,** and its name is bold.
- **A loss is each case in which another library has a lower number,** with or without the layout. A very small difference is also a loss.
- **All numbers come from one computer.** Another computer or browser gives other numbers. Compare the libraries, and not the milliseconds.

The site reads the numbers from the recorded files. Nobody types them into this page. The code of all libraries is [in the repo](../../../benchmarks/), so you can run it and correct it.

## HTML enhancers

This benchmark runs in Chrome. Plain JavaScript shows the cost of using a library. It has direct code for each case, and no signals. [The method](../../../benchmarks/enhancers/README.md) explains each case, and what the benchmark does not measure.

[The recorded results of the HTML enhancers](../../../benchmarks/results/enhancers.json)

### Why Swarupa loses these cases

Plain JavaScript wins most cases, because it changes only the elements that it must change. The table has the other reasons.

| Case | Reason |
|---|---|
| Start 1,000 components | Each component gets a scope, a signal, an effect and two listeners with their cleanup. Swarupa also sorts the components into the order of the page. |
| Start a list of 1,000 rows | Each row gets a scope, two signals and two effects. Plain JavaScript adds one listener for each row. |
| Update one value, 100 times in sequence | Each click starts an effect in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide). Lit changes the old text node, which needs less layout, and Swarupa makes a new one. The difference to Catalyst is very small. |
| Update 1,000 values with one event | Swarupa makes a new text node for each value. Lit changes the old nodes, which needs less layout. |
| Update every tenth row | `each()` gets a new list, and compares all rows with the page. Catalyst and petite-vue change only the rows that are different. The difference to Lit is very small. |
| Add 1,000 rows | `each()` also compares the rows that are on the page already. |
| Remove every tenth row | `each()` compares all rows with the page. Lit does not search the page, and Catalyst removes the elements directly. |
| Move the first row to the end | `each()` compares all rows to find the one that moves. Lit also compares the rows, but does not search the page. Catalyst and Stimulus move the element directly. |
| Remove 1,000 components | Swarupa stops the scope and the effect of each component, and removes the listener of each button. Lit, Catalyst and petite-vue do not remove these listeners one by one. |
| Memory of 1,000 components | A component keeps its scope, its signal, its effect and its cleanups. Catalyst keeps only one number for each component. Lit keeps the parts of its template, but it has no scope and no function that removes a listener. |
| Memory of 1,000 rows | A row keeps a scope, two signals and two effects. Catalyst keeps no signal or effect for a row. |

Stimulus and Catalyst have no function for lists. Their rows change with direct code, as in plain JavaScript.

## Signal engines

This benchmark runs in Node. It measures only signals, computed values and effects, and no page. [The method](../../../benchmarks/signals/README.md) explains the measurement. In some cases, a process gets one of two times. The result then shows both.

[The recorded results of the signal engines](../../../benchmarks/results/signals.json)

### Why the signals of Swarupa lose these cases

Each effect and each computed value of Swarupa can have cleanups, as a component can. This costs time in each run, and the other engines do less here. We did not measure each part of these losses.

| Case | Reason |
|---|---|
| Create 10,000 signals and effects | Each effect sets the owner of its cleanups when it runs, and gets a function that stops it. |
| Create 10,000 computed values | The first read of each value also sets the owner, and remembers a possible error. |
| 1 change starts 10,000 effects | Each effect sets the owner of its cleanups again. This is almost the full difference. |
| 1 of 1,000 computed values changes, 1 effect reads all | The effect calls a function of each value to find the changed one. alien-signals reads a flag of each value in one loop. |
| Chain of 1,000 computed values | Each value asks the one before it, with several calls. alien-signals checks the full chain in one loop. |
| Diamond with 10 levels, 100 changes | The check is the same as in the chain. |
| Same result, 10,000 effects | Swarupa puts all effects into its list, and then sees that nothing changed. Solid does not start this work. |
| Read 1 computed value 100,000 times | Each read remembers a possible error for its reader. |
