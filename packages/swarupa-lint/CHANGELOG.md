# swarupa-lint

## 0.3.2

No changes in this release.

## 0.3.1

### Patch Changes

- [#187](https://github.com/RofiSyahrul/swarupa/pull/187) [`ad2dfae`](https://github.com/RofiSyahrul/swarupa/commit/ad2dfae94f5bc823453d3844c234135350446fc1) - The documentation is at [swarupa.dev](https://swarupa.dev). The links in the README and on npm go to the new address. The old address redirects to it.

- [#191](https://github.com/RofiSyahrul/swarupa/pull/191) [`f42067f`](https://github.com/RofiSyahrul/swarupa/commit/f42067f5dba1e5f59be35d3fa0bad8a067434238) - npm finds the packages with more words, such as `custom-elements`, `signals` and `eslint-plugin`. The README of `swarupa` links to a new page: [Use Swarupa with an AI agent](https://swarupa.dev/start/ai-agents).

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.3.0

### Minor Changes

- [#180](https://github.com/RofiSyahrul/swarupa/pull/180) [`07cc5ac`](https://github.com/RofiSyahrul/swarupa/commit/07cc5ac4588a4f424e7bca015ba2acc2885f4766) - The new rule `needs-scope` reports a listener, an effect or other work that starts where no component cleans it up: after an `await`, in an event handler, in a timer, or in a callback of `then()`. ESLint and Oxlint have it. For Biome, the command `swarupa-lint` has it, with the new field `needs-scope` in `package.json`.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.2.0

No changes in this release.

## 0.1.1

### Patch Changes

- [#137](https://github.com/RofiSyahrul/swarupa/pull/137) [`fe331a0`](https://github.com/RofiSyahrul/swarupa/commit/fe331a0c364533a40aaba3994fad81961442e7aa) - npm shows the provenance of this package: the commit and the workflow that built it.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.1.0

### Minor Changes

- [#134](https://github.com/RofiSyahrul/swarupa/pull/134) [`0bbf3d5`](https://github.com/RofiSyahrul/swarupa/commit/0bbf3d5b6c50954f8f29e737287d73b55cea1601) - The first release. Two lint rules for components that use Swarupa.
  
  - `use-define` reports a component that does not use `define()`, such as a class. It works in ESLint, Oxlint and Biome.
  - `selectors` reports a selector with a name that is not in the markup of the component. It works in ESLint and Oxlint, and with the command `swarupa-lint`. It needs the markup in an `.astro` or `.html` file.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!
