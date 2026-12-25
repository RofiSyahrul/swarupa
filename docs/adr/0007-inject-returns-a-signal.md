# readFromParent() returns a signal

`shareWithChildren()` gives a value to the components inside a host, and `readFromParent()` reads the nearest one. A child can start before its parent ([ADR 0002](0002-setup-in-a-microtask.md)). `readFromParent()` thus returns a read-only signal. Its value is `undefined` until a parent provides one.

The alternative was an error when the parent is not ready. The same page would then work or fail with the sequence of its scripts.
