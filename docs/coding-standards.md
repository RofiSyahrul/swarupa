# Coding standards

The rules for code, tests and development text. `pnpm check` checks the rules that name a tool.

## Files and imports

- Use kebab-case for each file and folder. Biome checks this. Fixed names such as `SKILL.md` are exceptions.
- A relative import goes up at most two parents, and does not leave its package. Biome checks this. Only `tests/htmx-and-turbo/` imports the test helpers of `packages/swarupa/e2e/`.
- Node runs the TypeScript files directly. Use `import type` for types, `.ts` in imports, and erasable syntax only.
- Code that the browser shares with Node, the server or the build has its own file. Do not add a function to it that the browser does not need. A bundler does not always remove unused code.

## Code

- Mark a private class member with `#`. It is private at runtime, and the minifier makes its name short. Biome checks this. A class field without `#` is for functions outside the class.
- Use an object map for three or more results that depend on one key. Two results can be an `if` or a ternary. Biome rejects each `switch`.
- Use an object map if the code knows each key. Use a `Map` if the key can be any text, such as a text from a request. A `Map` has no inherited names, such as `toString`.
- Use a `Map` to look up an item by its exact key in a list of constants. Do the same for many lookups in one function. Use `find()` for a condition, or for one lookup in a list that can change.
- Put a static regex in a constant at the top of the file. Biome checks this. Tests can keep a regex in an assertion.
- Delete code, exports, files and dependencies that nothing uses. knip checks this.
- Write a comment only for a reason that the code cannot show.

## The library

- Each public export is a separate function. A bundler can then remove the functions that a page does not use.
- These prefixes in the name of a public function have a fixed meaning. Other names, such as `each`, need no prefix:
  - `bind…` keeps a part of the page equal to signals.
  - `read…` returns a read-only signal that follows its source.
  - `get…` returns a value now, and throws an error if it is missing.
  - `expose…` and `share…` give something to other code.
- Each public export has a short doc comment and a page in `docs/site/api/`.
- An error from the library names the component, the selector or the key, and says what is wrong.
- An error in the code of one component, effect or cleanup goes to `reportError()`. The others continue.
- Test a public type in `src/types.test.ts` of its package.

## Apps

These rules are for each folder in `apps/`.

- Keep code in the folder of the only component or feature that uses it. When a second feature needs it, move a component to `src/components/`, and other code to `src/lib/`.
- `src/pages/` has only routes. `src/shell/` has what each page has. `src/features/<name>/` has the rest. A feature can have more than one page.
- Imports go in one direction: `pages`, `features`, `shell`, then `components` and `lib`. A feature does not import another feature. Biome checks this.
- Import from another folder of `src/` with `#shell/…`, `#components/…` or `#lib/…`. `package.json` defines these names, so Node knows them too. Only a deep route in `src/pages/` needs `#features/…`.
- Import the variables and the fonts from the package `swarupa-design`, for example `swarupa-design/tokens.css`.
- Import the logos with `@brand/…`. `tsconfig.json` defines this name, because `package.json` cannot name a file outside its folder. Only an `.astro` file can use it.
- Read the files of the examples with `import.meta.glob('@examples/…')`. A file that a Node test imports cannot use it, and reads them with `node:fs`. A demo page imports its own files from `swarupa-examples/…`, with `?raw`, or with `?highlight` for code with its colors.
- Import an example with an Astro component from the package: `swarupa-examples/<name>/<name>.astro`. `swarupa-lint` follows this import, and not one with `@examples/…`.
- Put browser code in `<name>.client.ts`, and the logic of the frontmatter in `<name>.ts`. A component with one of these files has its own folder: `<name>/<name>.astro`.
- Put the logic that a `.client.ts` file imports in `<name>.shared.ts`. The server, the build and the Node tests can import it too. A shared file imports only types and other shared files.
- Put code that uses Swarupa or the DOM, and that two scripts share, in `<name>.browser.ts`. Only `.client.ts` files, other browser files and tests import it. `src/browser-code.test.ts` checks the imports of both kinds.
- Give the data to the logic as arguments. A Node test cannot import `astro:content`. No tool checks the types in the markup, so keep logic out of it.
- Put the styles in the `.astro` file of the component. Astro then scopes them. Only the base styles in the page shell are global. Biome formats and checks these files.
- Do not write an inline script or a `style` attribute. The Content-Security-Policy does not permit them.
- Define an environment variable in `env.schema` of `astro.config.ts`, and import it from `astro:env`. Only the config file itself and the files of Playwright read `process.env`.
- Give each page its own title, description and social image.
- Add a new page to `src/site-pages.ts`, with `isHidden` if a search engine must not show it. The sitemap and the social images use this list. A new file in `docs/site/` is in it already.
- Give each page landmarks and one `h1`. Its address has no slash at its end.
- Take an icon from Lucide, by its own path. A link to another site opens in a new tab, and its name says so.
- Show no motion to a reader who prefers less motion. Do not hide content in the HTML or CSS to animate it later.
- Make each page useful without JavaScript. Hide a control that cannot work with `@media (scripting: none)`.
- Write each command in `docs/site/` for npm, in a code block with the language `sh`. The site adds the tabs for pnpm and yarn. A command that it cannot change is an error in the build.
- If a link to another page of the site has an icon or a background, put its text in an element with `data-title`. Only this text moves to the title of the new page.

## Tests

- Put a test next to its code: `each.ts` and `each.test.ts`. The tests of an example are in `apps/docs/`, because a reader of the folder sees only the files that run. The Node test runner runs it with happy-dom.
- Test behavior through the public API. Count runs and calculations; do not measure time.
- Find an element that a user sees by its role and name. Simulate the user with `user-event`.
- Compare two elements with `assert.ok(a === b)`. When `assert.equal()` fails, it prints the full DOM, which takes minutes.
- Test focus, form values, moved elements, visibility and layout in real browsers with Playwright, in the folder `e2e/` of the package or app. The tests with htmx and Turbo are in `tests/htmx-and-turbo/`. happy-dom does not have them, or has them differently.
- The browser tests of the site ask for less motion, because a text that fades in has a weak contrast for a moment. In a test of a motion, call `page.emulateMedia({ reducedMotion: 'no-preference' })` before you open the page.

## Writing

These rules apply to specs, ADRs, issues, code comments, commit messages, agent files and `docs/site/`. They come from ASD-STE100 (Simplified Technical English). The landing page and the README introduction can be more free.

1. Write short sentences. An instruction has at most 20 words. A description has at most 25 words.
2. Put one instruction or one fact in each sentence.
3. Write instructions as commands: "Run `pnpm check`."
4. Use the active voice. Say who or what does the action.
5. Use one word for one meaning. Take the word from `GLOSSARY.md`.
6. Use simple verb tenses: present, past, simple future.
7. Write steps in a sequence as a numbered list.
8. Write without idioms and slang.
9. Write a decision in full. Do not refer to a question number from a chat.

### Names of people

These rules apply to the examples, the demos, `docs/site/`, the README files and their tests.

- For an invented person, use the name of a fictional character from pop culture. Do not use the name of a real person.
- Use the characters of one work in all the examples. The list in `apps/docs/src/features/examples/users.ts` shows which one.
- Use only the name, and no picture, logo or quote. A reader who does not know the character must understand the example.
- Put an email address on `example.com`.
- Credits, authors and sources keep their real names.

### Links to MDN

A page in `docs/site/` explains only Swarupa. For a Web API, it links to MDN:

- Link the first mention on each page. Do not link in a heading or a code block.
- Link only what a user can need to look up, such as `MutationObserver`. Do not link a basic word, such as `click`.
- If Swarupa has a page for the subject, link to that page first.
- Write the address without a language: `https://developer.mozilla.org/docs/Web/API/FormData`. MDN then selects the language of the reader.
- Open each new address one time. `pnpm check` does not check a link to another site.
