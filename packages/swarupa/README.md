# Swarupa

A tiny UI framework for HTML that the server renders. The name is Sanskrit for "one's own form". The HTML keeps its form, and the script adds only the behavior.

```sh
npm install swarupa
```

```html
<save-button><button type="button">Save</button></save-button>
```

```ts
import { define, on } from 'swarupa';

define('save-button', ({ host, get }) => {
  on(get('button'), 'click', () => host.classList.add('saved'));
});
```

It has signals, bindings, lists, form inputs and shared values. All of it has less than 5 KB, minified, with gzip. It has no dependencies.

## Documentation

- [Getting started](../../docs/site/start/getting-started.md) has a path for a bundler, for a CDN and for Astro.
- [The guides](../../docs/site/guide/components.md) explain one subject each.
- [The API](../../docs/site/api/setup/define.md) has a page for each function, with an example.
- [How it works](../../docs/site/more/how-it-works.md) explains the internals.

## Other packages

- [`swarupa-testing`](../swarupa-testing/README.md) has helpers to test your components.
- [`swarupa-lint`](../swarupa-lint/README.md) has lint rules for ESLint, Oxlint and Biome.

## Speed

[The benchmarks](../../docs/site/more/benchmarks.md) compare Swarupa with other libraries and with plain JavaScript. Swarupa loses some cases. [The comparison](../../docs/site/more/comparison.md) says when another library is the better choice, and [the limits](../../docs/site/more/limits.md) say what Swarupa cannot do.
