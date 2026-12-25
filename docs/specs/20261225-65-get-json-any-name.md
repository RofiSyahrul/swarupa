# A developer can give embedded JSON any name

**Status:** implemented. **Issue:** #65
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md)

`getJson()` put the name in a CSS selector without escapes. For a name with a double quote, the browser threw its own error. `getJson()` did not find a name with a backslash. Now `getJson()` reads the data of each name that HTML can have.

The user skipped both gates. The user did not approve these decisions one by one.

## Decisions

1. **`getJson()` compares the attribute `data-json` with the name in JavaScript.** Then no character of the name needs an escape. `CSS.escape()` is the alternative, but with it Firefox and WebKit do not find a name with half of a surrogate pair.
2. **If two script tags have the same name, `getJson()` still reads the first one.** This is the behavior of today.
3. **The error text has the name without escapes.** The developer can then search for the name of the code. For a name with a double quote, the script tag in the text is thus not correct HTML.
4. **`json()` writes a carriage return in the name as `&#13;`.** The HTML parser changes a plain carriage return into a line feed, so `getJson()` did not find that name.
5. **There is no changeset.** #23 adds the tool for changesets.

## Out of scope

- The tool for changesets → #23
- A name with the character U+0000: HTML cannot have it → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `getJson()` returns the data for a name with a double quote, and for a name with a backslash. | `get-json.test.ts` reads both names. `json.test.ts` reads the tags that `json()` makes. The browser test reads both names in the three browsers. | The tests "getJson reads the data of a name …" and "json keeps a name with special characters" pass. The browser test passes in Chromium 161, Firefox 162 and WebKit 27.2. With the source of `main`, it failed in all three. With `CSS.escape()`, it failed in Firefox and WebKit. |
| A missing name with a double quote gives the error of the library. | `get-json.test.ts` and the browser test compare the full text. | "getJson gives its own error for a missing name with a quote" passes in the same browsers, and failed with the source of `main`. The unit test passes too. |
| The size has less than 5,120 bytes. | `pnpm size` before and after. | 3,971 bytes before, and 3,989 bytes after. `pnpm test:package` passes with the packed packages. |
