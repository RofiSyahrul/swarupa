<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo.svg" alt="Swarupa" height="64">
  </picture>
</h1>

[![Check](https://github.com/RofiSyahrul/swarupa/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/RofiSyahrul/swarupa/actions/workflows/check.yml?query=branch%3Amain)
[![Size: under 5 KB](https://img.shields.io/badge/size-under_5_KB-86644a)](docs/adr/0008-size-and-dependencies.md)

A tiny UI framework for HTML that the server renders. Your server writes the page, in any language. Swarupa adds only the behavior.

The name is Sanskrit for "one's own form": the HTML keeps its form.

**Status:** before the first release. The packages are not on npm yet. The [milestones](https://github.com/RofiSyahrul/swarupa/milestones) show the plan.

## Example

The server renders a counter that starts at 3:

```html
<click-counter>
  <button type="button">Add one</button>
  <output>3</output>
</click-counter>
```

The script reads this number, and continues from there:

```ts
import { bindText, define, on, signal } from 'swarupa';

define('click-counter', ({ get }) => {
  const output = get('output');
  const count = signal(Number(output.textContent));

  bindText(output, () => count.value);
  on(get('button'), 'click', () => {
    count.value++;
  });
});
```

Without the script, the reader still sees the 3. The code is in [`examples/click-counter`](examples/click-counter/). The site has [larger demos](https://swarupa.sr0f.workers.dev/demos), with and without JavaScript.

## Size

Swarupa is under 5 KB, minified, with gzip. This includes all functions: components, signals, bindings, lists, form inputs and shared values. It has no dependencies. Your bundler removes the functions that you do not use.

## When to use something else

- **The browser makes the page from data.** Swarupa has no templates in JavaScript.
- **You support old browsers.** Swarupa works in all browsers of [Baseline Widely Available](https://web.dev/baseline), without polyfills.
- **You need a promise of support.** There is none.

The [comparison](https://swarupa.sr0f.workers.dev/more/comparison) names a better library for each case. The [benchmarks](https://swarupa.sr0f.workers.dev/more/benchmarks) also show the cases that Swarupa loses.

## Documentation

- [Getting started](https://swarupa.sr0f.workers.dev/start/getting-started) has a path for a bundler, for a CDN and for Astro.
- [The guide](https://swarupa.sr0f.workers.dev/guide) explains one subject on each page.
- [The API](https://swarupa.sr0f.workers.dev/api) has a page for each function, with an example.
- [How it works](https://swarupa.sr0f.workers.dev/more/how-it-works) explains the internals.
- [Limits](https://swarupa.sr0f.workers.dev/more/limits) says what Swarupa cannot do.

## Packages

| Package | Content |
|---|---|
| [`swarupa`](packages/swarupa/) | The library |
| [`swarupa-testing`](packages/swarupa-testing/) | Helpers to test your components |
| [`swarupa-lint`](packages/swarupa-lint/) | Lint rules for ESLint, Oxlint and Biome |

## Development

You need Node 24 and pnpm 11.

```sh
pnpm install
pnpm check
```

[`CONTRIBUTING.md`](CONTRIBUTING.md) explains the workflow. [`docs/adr/`](docs/adr/) has the reasons for the design.

## Support

The goals are good engineering and use in the maintainer's own projects. There is no promise of support.

- **A bug or an idea:** open an [issue](https://github.com/RofiSyahrul/swarupa/issues/new/choose).
- **A security problem:** use the private form in [`SECURITY.md`](SECURITY.md), not an issue.

## License

[MIT](LICENSE)
