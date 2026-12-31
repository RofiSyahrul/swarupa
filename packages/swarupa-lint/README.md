# swarupa-lint

Lint rules for components that use [Swarupa](https://github.com/RofiSyahrul/swarupa). They work with ESLint, Oxlint and Biome.

```sh
npm install --save-dev swarupa-lint
```

- `use-define` reports a component that is a class.
- `selectors` reports a selector with a name that is not in the markup of the component.
- `needs-scope` reports a listener, an effect or other work that starts where no component cleans it up, for example after an `await`.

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

[Lint rules](https://swarupa.sr0f.workers.dev/guide/lint-rules) has the config of each linter, the options and the limits.
