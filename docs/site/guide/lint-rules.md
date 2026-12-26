---
order: 100
---

# Lint rules

The package `swarupa-lint` finds two mistakes before you open the browser. It needs Node 24 or later.

```sh
npm install --save-dev swarupa-lint
```

Install your linter too.

| Rule | It reports |
|---|---|
| `use-define` | A component that is a class. Make it with [`define()`](../api/setup/define.md), so that it cleans up when it goes away. |
| `selectors` | A selector with a name that is not in the markup of the component. Also a selector that is not a text in the call, because the rule cannot read it. |

`selectors` needs the markup in an `.astro` or `.html` file. [The option `markup`](#the-option-markup) gives its path. If your server uses other templates, use only `use-define`.

| Linter | `use-define` | `selectors` |
|---|---|---|
| [ESLint](#eslint) and [Oxlint](#oxlint) | Yes | Yes |
| [Biome](#biome) | Yes | With the command `swarupa-lint` |

A plugin of Biome cannot read a second file, and `selectors` needs the markup.

The configs here are for scripts with the name `<name>.client.ts` next to `<name>.astro`. Change the paths for your project.

## ESLint

ESLint needs `typescript-eslint` to read TypeScript, so install both:

```sh
npm install --save-dev eslint typescript-eslint
```

Put this in `eslint.config.js`:

```js
import swarupa from 'swarupa-lint';
import tseslint from 'typescript-eslint';

export default [
  {
    files: ['src/**/*.client.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { swarupa },
    rules: {
      'swarupa/use-define': 'error',
      'swarupa/selectors': ['error', { markup: '{dir}/{name}.astro' }],
    },
  },
];
```

## Oxlint

Put this in `.oxlintrc.json`:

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

Biome 2.6 or later is necessary. Put this in `biome.json` for `use-define`:

```json
{
  "plugins": [{ "path": "swarupa-lint/useDefine", "includes": ["src/**/*.client.ts"] }]
}
```

For `selectors`, add this field to `package.json`:

```json
{
  "swarupa-lint": {
    "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }]
  }
}
```

Then run the command after Biome:

```sh
npx biome check && npx swarupa-lint
```

- `scripts` is a pattern or a list of patterns. A pattern that starts with `!` leaves out files.
- The command does not look in `node_modules`.
- A pattern that finds no script is an error.

The command also works without a linter. It checks only `selectors`.

## The option `markup`

`markup` is the path of the markup for each script:

- `{dir}` is the folder of the script.
- `{name}` is its file name without `.ts` or `.client.ts`. It is the same for `.js`.

## Scripts without `.client.ts`

In [the bundler path](../start/getting-started.md#with-a-bundler), `save-button.ts` is next to `index.html`. The markup is then `{dir}/index.html`.

The rule needs the markup of each script that you select. A test or a file with a token has no markup, and gives an error. Leave these files out. In ESLint, use `ignores`:

```js
import swarupa from 'swarupa-lint';
import tseslint from 'typescript-eslint';

export default [
  {
    files: ['**/*.ts'],
    ignores: ['**/*.test.ts', '**/*-token.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { swarupa },
    rules: {
      'swarupa/use-define': 'error',
      'swarupa/selectors': ['error', { markup: '{dir}/index.html' }],
    },
  },
];
```

For the command, use a `!`:

```json
{
  "swarupa-lint": {
    "selectors": [
      {
        "scripts": ["**/*.ts", "!**/*.test.ts", "!**/*-token.ts"],
        "markup": "{dir}/index.html"
      }
    ]
  }
}
```

## What `selectors` reads

It checks each tag, class, id and attribute name in the selectors of `get()`, `query()`, `queryAll()` and `delegate()`.

- **`.astro`:** a name must be in this file, or in an `.astro` file that it imports, at each depth. The paths in `imports` of `package.json` work.
- **`.html`:** a name must be in this file. The rule sees the same elements as a browser, and the content of each [`<template>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template).

## Limits

- The rule checks the setup of `define()` and `each()`. It does not check another function that gets the setup context.
- It does not check the position of an element. `get()` reports that in the browser.
- It cannot find a name that comes from a variable, for example `class:list={[tone]}`, or that a script adds. Use a different selector for that element.
- It cannot find an import through `paths` in `tsconfig.json`. This is an error, because the markup is then not complete.
- An editor checks a script when the script changes. After a change of the markup, run the linter again.
