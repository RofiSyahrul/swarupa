# A reviewer sees each change of the public API

**Status:** implemented. **Issue:** #153
**ADRs:** [0016](../adr/0016-stable-api.md), [0014](../adr/0014-lint-package.md)

A pull request can change the public API without a sign in the review. After 1.0, such a change can break the code of users in a minor version. The repo gets a file with the public API of the three packages, and `pnpm check` fails if it does not agree with the code.

## Decisions

1. **One file, `docs/public-api.md`, has the API of the three packages.** The packages always have the same version, so a reviewer looks in one place.
2. **The types come from `rolldown-plugin-dts`, which also builds the published types.** TypeScript 7 has no JavaScript API, so tools such as API Extractor do not work. The check needs no build and no new dependency.
3. **The file also shows the types that have no export, if an export uses them.** They are in their own block. A change of `Match` can break correct code, while the signature of `get()` stays the same. A new name for such a type thus also changes the file.
4. **The file has no comments, except `@deprecated` with its text.** This tag is the first step when a function leaves the API. The API pages show the changes of documented behavior.
5. **The declarations are in the sequence of their names, and Biome formats them.** Code that moves to a different file thus changes nothing. Biome divides a long signature into more lines.
6. **For `swarupa-lint`, the file has each name that a user writes.** These are the rules with the schemas of their options, the command, the paths, and the field in `package.json`. The type of the plugin object is not there, because users do not write it.
7. **The type of the field in `package.json` moves from `command.ts` to `settings.ts`.** An import of `command.ts` runs the command. The behavior stays the same.
8. **`pnpm api` compares the file with the code, and `pnpm api:update` writes it.** `pnpm api` is a part of `pnpm check`, so it also runs in CI and before each commit. The error has the changed lines and the name of the command.
9. **The check does not say if a change is a breaking change.** The reviewer decides this with ADR 0016.

The user approved all decisions. After the review, the text of decision 5 about long signatures became more exact.

## Design

- `scripts/public-api/main.ts` reads the packages, and compares or writes the file. `rules.ts` has the logic without files: it sorts the declarations, removes the comments, makes the Markdown and compares two texts.
- The entries come from `publishConfig.exports` in each `package.json`, because a user gets these. A new entry is thus in the file without a change of the script.
- `scripts/build/types.ts` has the settings of the types for the build and for the check, so both have the same types. `swarupa-testing/node` has no exports, and the file says so.
- `AGENTS.md` gets the file and the command. `lefthook.yml` gets the job.

## Out of scope

- The markup that an author writes, such as `data-key`, and the address of the CDN file → not planned
- A decision by a tool if a change is a breaking change → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The file has each export of `swarupa` and `swarupa-testing` with its type, and the rules of `swarupa-lint` with their settings. | A script compares the names in the file with the exports in `dist/index.d.ts` of each built package, and with the rules of the plugin. | The script found equal names: 27 exports of `swarupa`, 3 of `swarupa-testing`, and none of `swarupa-testing/node`. The two rules and their schemas are equal to those of the plugin. |
| `pnpm check` or CI fails if the file does not agree with the code. The error names the command that updates it. | Change the type of an export, a rule option and a field name, one at a time. `pnpm api` fails each time, with the changed line and `pnpm api:update`. After the update it passes. | `pnpm api` ended with exit code 1 for each of the three changes. For the export, it printed `+ export declare function getJson<T>(root: ParentNode, name: string \| null): T;` and "run `pnpm api:update`". After the update, it passed. A changed command, path for Biome, entry and `@deprecated` also failed. |
| A change of only internal code does not change the file. | Tests in `rules.test.ts` for the sequence and the comments. By hand: Change a function body. Add a private helper. Move an export to a different file. Change a doc comment. `pnpm api` passes after each change. | `rules.test.ts` passes: "the sequence of the source changes nothing" and "comments change nothing". After each of the four changes by hand, `pnpm api` printed "docs/public-api.md agrees with the code". |
