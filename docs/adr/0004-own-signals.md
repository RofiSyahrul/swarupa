# Our own signals, with effects in a microtask

Swarupa has its own signals and does not use an existing signal engine. Each effect and each computed value must own cleanups, in the same way as a component. The own code also keeps the size small. The cost is that we must test and measure the algorithm ourselves.

Effects always wait for a microtask, so many changes start an effect only one time. There is thus no `batch()`: it would do nothing. The opposite need is real: to run the waiting work now, for example before a measurement of the page. The public function `flush()` does this. `untracked()` reads a signal without following it.

## Consequences

- People who know other signal libraries will ask for `batch()`. The documentation explains why it is not there.
