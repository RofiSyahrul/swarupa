# swarupa-lint

Lint rules for components that use [Swarupa](../swarupa/README.md).

| Rule | It reports |
|---|---|
| `use-define` | A component that is a class. Make it with `define()`, so that it cleans up when it goes away. |
| `selectors` | A selector with a name that is not in the markup of the component. |

| Linter | `use-define` | `selectors` |
|---|---|---|
| ESLint, Oxlint | Yes | Yes |
| Biome | Yes | With the command `swarupa-lint` |

A plugin of Biome cannot read a second file, and `selectors` needs the markup.

## ESLint

```js
import swarupa from 'swarupa-lint';

export default [
  {
    files: ['src/**/*.client.ts'],
    plugins: { swarupa },
    rules: {
      'swarupa/use-define': 'error',
      'swarupa/selectors': ['error', { markup: '{dir}/{name}.astro' }],
    },
  },
];
```

ESLint needs a parser for TypeScript, for example `typescript-eslint`.

## Oxlint

```json
{
  "jsPlugins": ["swarupa-lint"],
  "overrides": [
    {
      "files": ["src/**/*.client.ts"],
      "rules": {
        "swarupa/use-define": "error",
        "swarupa/selectors": ["error", { "markup": "{dir}/{name}.astro" }]
      }
    }
  ]
}
```

The support for plugins in Oxlint is alpha.

## Biome

```json
{
  "plugins": [{ "path": "swarupa-lint/useDefine", "includes": ["src/**/*.client.ts"] }]
}
```

Biome 2.6 or later is necessary. For `selectors`, add this field to `package.json`, and run `swarupa-lint` after `biome check`:

```json
"swarupa-lint": {
  "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }]
}
```

- `scripts` is a pattern or a list of patterns. A pattern that starts with `!` leaves out files.
- The command does not look in `node_modules`.
- A pattern that finds no script is an error.

## The option `markup`

`markup` is the path of the markup for each script. `{dir}` is the folder of the script. `{name}` is its file name without `.ts` or `.client.ts`, and the same for `.js`.

## What `selectors` reads

It checks each tag, class, id and attribute name in the selectors of `get()`, `query()`, `queryAll()` and `delegate()`. The option `markup` names an `.astro` or `.html` file:

- **`.astro`:** a name must be in this file, or in an `.astro` file that it imports, at any depth. The paths in `imports` of `package.json` work.
- **`.html`:** a name must be in this file. The rule sees the same elements as a browser, and the content of each `<template>`.

**Limits:**

- The rule reads only `.astro` and `.html` markup.
- It checks the setup of `define()` and `each()`. It does not check another function that gets the context from a setup.
- It does not check the position of an element. `get()` reports that in the browser.
- It cannot find a name that comes from a variable, for example `class:list={[tone]}`, or that a script adds. Use a different selector for that element.
- It cannot find an import through `paths` in `tsconfig.json`. This is an error, because the markup is then not complete.
- An editor checks a script when the script changes. After a change of the markup, run the linter again.
