# A developer can give embedded JSON any name

**Status:** planned. **Issue:** #65
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md)

`getJson()` put the name in a CSS selector without escapes. A double quote in the name gave the error of the browser, and a name with a backslash was not found. Now `getJson()` reads the data of each name that HTML can have.

The user skipped both gates. The user did not approve these decisions one by one.

## Decisions

1. **`getJson()` compares the attribute `data-json` with the name in JavaScript.** Then no character of the name needs an escape. `CSS.escape()` is the alternative, but with it Firefox and WebKit do not find a name with half of a surrogate pair. Some DOM libraries for tests also do not have it.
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
| `getJson()` returns the data for a name with a double quote, and for a name with a backslash. | `get-json.test.ts` reads both names. `json.test.ts` reads the tags that `json()` makes. The browser test reads both names in the three browsers. | |
| A missing name with a double quote gives the error of the library. | `get-json.test.ts` and the browser test compare the full text. | |
| The size has less than 5,120 bytes. | `pnpm size` before and after. | |
