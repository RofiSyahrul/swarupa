# Swarupa

A tiny UI framework for HTML that the server renders. The name is Sanskrit for "one's own form". The HTML keeps its form, and the script adds only the behavior.

```sh
npm install swarupa
```

The server renders a form field and a text:

```html
<name-field>
  <form>
    <label>Name <input name="name" value="Luffy" autocomplete="off" /></label>
    <button type="reset">Reset</button>
  </form>
  <p>Hello, <output>Luffy</output>!</p>
</name-field>
```

The script keeps them equal:

```ts
import { bindInput, bindText, define, on, signal } from 'swarupa';

define('name-field', ({ get }) => {
  const input = get('input');
  const name = signal(input.value);

  bindInput(input, 'value', name);
  bindText(get('output'), () => name.value || 'you');
  // The Enter key sends a form with one field, and this form has nothing to send.
  on(get('form'), 'submit', (event) => event.preventDefault());
});
```

The code is in [`examples/name-field`](https://github.com/RofiSyahrul/swarupa/tree/main/examples/name-field).

Swarupa has signals, bindings, lists, form inputs and shared values. All of it is under 5 KB, minified, with gzip. It has no dependencies.

## Documentation

- [Getting started](https://swarupa.sr0f.workers.dev/start/getting-started) has a path for a bundler, for a CDN and for Astro.
- [The guide](https://swarupa.sr0f.workers.dev/guide) explains one subject on each page.
- [The API](https://swarupa.sr0f.workers.dev/api) has a page for each function, with an example.
- [How it works](https://swarupa.sr0f.workers.dev/more/how-it-works) explains the internals.

## Other packages

- [`swarupa-testing`](https://github.com/RofiSyahrul/swarupa/tree/main/packages/swarupa-testing) has helpers to test your components.
- [`swarupa-lint`](https://github.com/RofiSyahrul/swarupa/tree/main/packages/swarupa-lint) has lint rules for ESLint, Oxlint and Biome.

## Speed

[The benchmarks](https://swarupa.sr0f.workers.dev/more/benchmarks) compare Swarupa with other libraries and with plain JavaScript. Swarupa loses some cases. [The comparison](https://swarupa.sr0f.workers.dev/more/comparison) says when another library is the better choice, and [the limits](https://swarupa.sr0f.workers.dev/more/limits) say what Swarupa cannot do.

## Support

There is no promise of support. Report a bug in an [issue](https://github.com/RofiSyahrul/swarupa/issues/new/choose). Report a security problem in the [private form](https://github.com/RofiSyahrul/swarupa/security/advisories/new).
