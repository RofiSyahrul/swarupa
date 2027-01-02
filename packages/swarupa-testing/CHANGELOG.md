# swarupa-testing

## 0.3.2

### Patch Changes

- Updated dependencies [[`fbfca68`](https://github.com/RofiSyahrul/swarupa/commit/fbfca683ae7d76bcde1986795da03d52bde98ead), [`2a0588d`](https://github.com/RofiSyahrul/swarupa/commit/2a0588d3b906b20b3843de83d6caa3b4d52a1b2e), [`f425c0e`](https://github.com/RofiSyahrul/swarupa/commit/f425c0e367f0764b45715703f2317e73bcfbbcdf)]:
  - swarupa@0.3.2

## 0.3.1

### Patch Changes

- [#187](https://github.com/RofiSyahrul/swarupa/pull/187) [`ad2dfae`](https://github.com/RofiSyahrul/swarupa/commit/ad2dfae94f5bc823453d3844c234135350446fc1) - The documentation is at [swarupa.dev](https://swarupa.dev). The links in the README and on npm go to the new address. The old address redirects to it.

- [#191](https://github.com/RofiSyahrul/swarupa/pull/191) [`f42067f`](https://github.com/RofiSyahrul/swarupa/commit/f42067f5dba1e5f59be35d3fa0bad8a067434238) - npm finds the packages with more words, such as `custom-elements`, `signals` and `eslint-plugin`. The README of `swarupa` links to a new page: [Use Swarupa with an AI agent](https://swarupa.dev/start/ai-agents).
- Updated dependencies [[`ad2dfae`](https://github.com/RofiSyahrul/swarupa/commit/ad2dfae94f5bc823453d3844c234135350446fc1), [`f42067f`](https://github.com/RofiSyahrul/swarupa/commit/f42067f5dba1e5f59be35d3fa0bad8a067434238)]:
  - swarupa@0.3.1

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.3.0

### Minor Changes

- [#179](https://github.com/RofiSyahrul/swarupa/pull/179) [`0caee1c`](https://github.com/RofiSyahrul/swarupa/commit/0caee1c57cab5dfdca5cade390663a2a959a39d4) - `swarupa-testing/node` can test a component that is a form field. Install `element-internals-polyfill` next to happy-dom. The import then loads it. A project without form fields does not need it.

### Patch Changes

- Updated dependencies [[`e4baa36`](https://github.com/RofiSyahrul/swarupa/commit/e4baa3682d2532b4069878cc08e79b4220112615), [`0caee1c`](https://github.com/RofiSyahrul/swarupa/commit/0caee1c57cab5dfdca5cade390663a2a959a39d4), [`5440100`](https://github.com/RofiSyahrul/swarupa/commit/5440100f9f806fa197fef5c8183444e164c721fc), [`5440100`](https://github.com/RofiSyahrul/swarupa/commit/5440100f9f806fa197fef5c8183444e164c721fc), [`44b97be`](https://github.com/RofiSyahrul/swarupa/commit/44b97be52687a3bb815c348bad941f37d455886a), [`89f08e5`](https://github.com/RofiSyahrul/swarupa/commit/89f08e5553498d990b633d47c5fff0b9c507cc55), [`e4baa36`](https://github.com/RofiSyahrul/swarupa/commit/e4baa3682d2532b4069878cc08e79b4220112615), [`a0cfb06`](https://github.com/RofiSyahrul/swarupa/commit/a0cfb067288dd9de14f8395444486271033b5762)]:
  - swarupa@0.3.0

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.2.0

### Patch Changes

- Updated dependencies [[`0738edd`](https://github.com/RofiSyahrul/swarupa/commit/0738edd595a7e16500272dedc7af9488bca09e24), [`0738edd`](https://github.com/RofiSyahrul/swarupa/commit/0738edd595a7e16500272dedc7af9488bca09e24), [`436d145`](https://github.com/RofiSyahrul/swarupa/commit/436d14544eb53ddd4070c78ecdcc9d09efa5451b)]:
  - swarupa@0.2.0

## 0.1.1

### Patch Changes

- [#137](https://github.com/RofiSyahrul/swarupa/pull/137) [`fe331a0`](https://github.com/RofiSyahrul/swarupa/commit/fe331a0c364533a40aaba3994fad81961442e7aa) - npm shows the provenance of this package: the commit and the workflow that built it.
- Updated dependencies [[`fe331a0`](https://github.com/RofiSyahrul/swarupa/commit/fe331a0c364533a40aaba3994fad81961442e7aa)]:
  - swarupa@0.1.1

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.1.0

### Minor Changes

- [#134](https://github.com/RofiSyahrul/swarupa/pull/134) [`0bbf3d5`](https://github.com/RofiSyahrul/swarupa/commit/0bbf3d5b6c50954f8f29e737287d73b55cea1601) - The first release. Helpers to test components that use Swarupa, with each test runner, in Node and in a real browser.
  
  - `mount()` puts HTML on the page and starts its components. `cleanup()` removes the HTML of all `mount()` calls.
  - `json()` makes the script tag that `getJson()` reads.
  - `swarupa-testing/node` gives Node a page, with happy-dom. Install `@happy-dom/global-registrator` too.

### Patch Changes

- Updated dependencies [[`0bbf3d5`](https://github.com/RofiSyahrul/swarupa/commit/0bbf3d5b6c50954f8f29e737287d73b55cea1601)]:
  - swarupa@0.1.0

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!
