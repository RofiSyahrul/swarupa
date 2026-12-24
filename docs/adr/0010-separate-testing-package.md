# The test helpers are a separate package

> **Superseded in part by [ADR 0014](0014-lint-package.md):** the rule about versions is for three packages.

`swarupa-testing` has the helpers for component tests, such as `mount()`. It uses only the public API of `swarupa`. Test code and its optional dependencies thus stay out of the library.

- `swarupa` is a peer dependency. A second copy of the library has its own queue, and `flush()` would then do nothing, without an error.
- The tests of `swarupa` use a small private helper, not `swarupa-testing`. If they used it, the two packages would depend on each other. A test could also load the source and the built copy together.
- Both packages always have the same version.
