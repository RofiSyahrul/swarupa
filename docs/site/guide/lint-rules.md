---
order: 100
---

# Lint rules

The package `swarupa-lint` finds three mistakes before you open the browser. It needs Node 24 or later.

```sh
npm install --save-dev swarupa-lint
```

Install your linter too.

| Rule | It reports |
|---|---|
| `use-define` | A component that is a class. Make it with [`define()`](../api/setup/define.md), so that it cleans up when it goes away. |
| `selectors` | A selector with a name that is not in the markup of the component. Also a selector that is not a text in the call, because the rule cannot read it. |
| `needs-scope` | A listener, an effect or other work that starts where [no component cleans it up](#what-needs-scope-reads), for example after an `await`. |

`selectors` needs the markup in an `.astro` or `.html` file. [The option `markup`](#the-option-markup) gives its path. If your server uses other templates, use only the other two rules.

| Linter | `use-define` | `selectors` | `needs-scope` |
|---|---|---|---|
| [ESLint](#eslint) and [Oxlint](#oxlint) | Yes | Yes | Yes |
| [Biome](#biome) | Yes | With the command `swarupa-lint` | With the command `swarupa-lint` |

A plugin of Biome cannot read a second file or follow the paths of the code. The command does this.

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
      'swarupa/needs-scope': 'error',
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
        "swarupa/needs-scope": "error",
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

For `selectors` and `needs-scope`, add this field to `package.json`:

```json
{
  "swarupa-lint": {
    "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }],
    "needs-scope": "src/**/*.client.ts"
  }
}
```

Then run the command after Biome:

```sh
npx biome check && npx swarupa-lint
```

- `scripts` and `needs-scope` are a pattern or a list of patterns. A pattern that starts with `!` leaves out files.
- The command does not look in `node_modules`.
- A pattern that finds no script is an error.

The command checks only the rules that have a field. It also works without a linter, but it does not have `use-define`.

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
      'swarupa/needs-scope': 'error',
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

### Limits of `selectors`

- The rule checks the setup of `define()` and `each()`. It does not check another function that gets the setup context.
- It does not check the position of an element. `get()` reports that in the browser.
- It cannot find a name that comes from a variable, for example `class:list={[tone]}`, or that a script adds. Use a different selector for that element.
- It cannot find an import through `paths` in `tsconfig.json`. This is an error, because the markup is then not complete.
- An editor checks a script when the script changes. After a change of the markup, run the linter again.

## What `needs-scope` reads

> Needs `swarupa-lint` 0.3 or later.

A setup, an [effect](../api/signals/effect.md) and a [computed value](../api/signals/computed.md) clean up the work that starts in them. The rule finds work that starts at a different time, so nothing cleans it up. These lines are in a setup:

```ts
async function load() {
  const order = await request(host.dataset.url);
  effect(() => show(order)); // An error: it is after an await.
}
on(host, 'click', () => {
  onCleanup(stop); // An error: it is in an event handler.
});
```

To correct it, start the work in the setup. Put the answer in a [signal](../api/signals/signal.md), which the work follows:

```ts
const order = signal<Order | null>(null);
effect(() => show(order.value));
async function load() {
  order.value = await request(host.dataset.url);
}
```

The rule checks each function of Swarupa that adds a cleanup:

- `on()`, `delegate()`, `onCleanup()`, `getAbortSignal()` and `onVisible()`
- `effect()`, `computed()` and `savedSignal()`
- `each()`, `shareWithChildren()`, and all functions that start with `bind` or `read`

It reports them in these places of a setup:

- **After an `await`.** The rule follows `if`, `return`, `try` and loops. It reports a call only if an `await` can run before it.
- **In an event handler** of `on()`, `delegate()` or [`addEventListener()`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener).
- **In a function that runs later:** in [`setTimeout()`](https://developer.mozilla.org/docs/Web/API/Window/setTimeout), `setInterval()`, [`requestAnimationFrame()`](https://developer.mozilla.org/docs/Web/API/Window/requestAnimationFrame), [`requestIdleCallback()`](https://developer.mozilla.org/docs/Web/API/Window/requestIdleCallback), [`queueMicrotask()`](https://developer.mozilla.org/docs/Web/API/Window/queueMicrotask), and in the `then()`, `catch()` or `finally()` of a [`Promise`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Promise).

In an event handler, two forms are correct, because the component is still on the page:

```ts
on(handle, 'pointerdown', () => {
  // The code keeps the function that removes the listener.
  const stop = on(document, 'pointermove', move);
  // The browser removes a listener with `once` after the first event.
  on(document, 'pointerup', () => stop(), { once: true });
});
```

A function that returns no such function, for example `each()` or `computed()`, is always an error there. So is `once` with a list of events, because the browser removes only the listener of the first event.

After an `await` and in a function that runs later, the rule reports these forms too. The component can leave the page before this code runs. If your code checks this, disable the rule for that line. The command cannot disable one line.

### Limits of `needs-scope`

- The rule checks the setup of `define()` and `each()`, and the functions in it. If the code gives a function of the same file by its name, such as `on(button, 'click', open)`, the rule checks it too.
- It does not know that an event handler calls another function, for example `open()` in `on(button, 'click', () => open())`.
- It does not know when another library calls a function, or an observer of the browser. It handles this function as the code around it.
- It does not report a call in the function of [`readOnEvent()`](../api/setup/read-on-event.md), or in the function of [`onVisible()`](../api/setup/on-visible.md) in an event handler.
- It does not know when other code calls a function in an object, for example `{ onOpen: () => effect(update) }`. It then reports only the calls after an `await` in this function.
- It reads only `import { effect } from 'swarupa'`, and not `import * as swarupa from 'swarupa'`.
