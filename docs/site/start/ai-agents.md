---
order: 20
---

# Use Swarupa with an AI agent

A coding agent can read this documentation as Markdown, and check its own components with lint rules and tests. Set this up one time for each project.

## Give the documentation to the agent

Give this address to the agent:

```text
https://swarupa.dev/llms.txt
```

It is a list of all pages, with one sentence about each. Each link opens the Markdown of its page, so the agent reads only the pages that it needs.

- **For one page,** add `.md` to its address, for example `https://swarupa.dev/guide/components.md`.
- **For a tool that cannot open links,** use `https://swarupa.dev/llms-full.txt`. It has the text of all pages, and fills a large part of the context of an agent.

## Copy the rules into `AGENTS.md`

Many agents read the file `AGENTS.md` in the main folder of a project. If your agent reads a different file, use that one. Copy this text into it:

```md
## Swarupa components

Before you write or change a component, open
https://swarupa.dev/llms.txt. Read "Components", "Tests"
and the page of each Swarupa function that you use.

- Write the HTML of a component in the template of the
  server, with its first state. It must be useful before
  the script runs.
- Register the component with `define()` and a setup
  function. Find the elements of this HTML in the setup.
  Read the first state from them.
- Start each listener, binding and effect directly in the
  setup, before the first `await`.
- Put the script in `<name>.client.ts`, next to its
  template `<name>.astro`.
- Write a test for each component in `<name>.test.ts`, with
  `mount()` from `swarupa-testing`. After each change, call
  `flush()` before you check the page.
- Run `npm run lint` and `npm test`. The work is complete
  when both pass.
```

Change the names of the files for your project, for example `<name>.html` for a plain HTML template. The next two sections add the two commands.

## Add the lint rules

`swarupa-lint` finds three mistakes that an agent can make:

- A component that is a class
- A selector that is not in the HTML
- Work that nothing cleans up

It needs Node 24 or later. This is the setup with ESLint:

1. Install the packages:

   ```sh
   npm install swarupa
   npm install --save-dev swarupa-lint eslint typescript-eslint
   ```

2. Copy the config for [ESLint](../guide/lint-rules.md#eslint) into `eslint.config.js`. Then change it for your project:

   - **`files`** must have the path of each script with a component. ESLint skips the other scripts without a message. [Scripts without `.client.ts`](../guide/lint-rules.md#scripts-without-clientts) has an example.
   - **`markup`** is `{dir}/{name}.html` for a plain HTML template next to the script. For other templates, remove the rule `selectors`, because it [reads only `.astro` and `.html`](../guide/lint-rules.md#what-selectors-reads).

3. Add the command to `package.json`. In a new project, also set the field `type` to `module`, because the config is an ES module:

   ```json
   {
     "scripts": {
       "lint": "eslint ."
     }
   }
   ```

For [Oxlint](../guide/lint-rules.md#oxlint) and [Biome](../guide/lint-rules.md#biome), use their config. With Biome, the command is `biome check && swarupa-lint`.

## Add the tests

1. Install the helpers, and happy-dom for tests in Node:

   ```sh
   npm install --save-dev swarupa-testing @happy-dom/global-registrator
   ```

2. Copy the [setup file](../guide/tests.md#tests-in-node) into `setup-tests.js`.

3. Add the command to `package.json`, next to `lint`:

   ```json
   {
     "scripts": {
       "lint": "eslint .",
       "test": "node --import ./setup-tests.js --test"
     }
   }
   ```

The two commands do not check the types of TypeScript. For this, also run `tsc` with [this `tsconfig.json`](../guide/tests.md#tests-in-node).

[Tests](../guide/tests.md) shows how to write a test, and what needs a real browser.
