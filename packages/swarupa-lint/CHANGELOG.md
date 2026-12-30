# swarupa-lint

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
