# swarupa-lint

Lint rules for components that use [Swarupa](../swarupa/README.md). They work with ESLint, Oxlint and Biome.

```sh
npm install --save-dev swarupa-lint
```

- `use-define` reports a component that is a class.
- `selectors` reports a selector with a name that is not in the markup of the component.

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

[Lint rules](../../docs/site/guide/lint-rules.md) has the config of each linter, the options and the limits.
