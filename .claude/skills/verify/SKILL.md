---
name: verify
description: Prove in real browsers and with the packed package that a change works, and collect the evidence. Use after the review and before a pull request, or when the user asks if a change really works.
---

# Verify

Unit tests show that the code does what its author expected. This skill shows that the change works for a user of the library or a reader of the site.

## Rules for evidence

- **Assert the end state.** A script that ended without an error is not proof, and a screenshot alone is not proof.
- **Use the path of the user.** Click, type and press keys. Find elements by role and name.
- **See the check fail.** For a new check, put the defect back for a short time and see the check go red.
- **Look at the evidence of a failed check** before you change the product. The check can be wrong.
- **Say what you did not verify,** and why.

Put screenshots, traces and logs in `.scratch/verify/<issue>/`. Git ignores this folder.

## Steps

1. Run `pnpm check`. Stop if it fails.
2. Find each kind of change in the table. A diff can have more than one kind. Collect the evidence for each.
3. Do each check of the spec that is not a unit test.
4. Write the evidence in the "Checks" table of the spec: the test name, or the command and the line of its output that proves the criterion.

*Done when:* each acceptance criterion and each kind of change has evidence, or the report says that it is not verified.

| Kind | Paths | Evidence |
|---|---|---|
| Library | `packages/` | `pnpm test:affected` and `pnpm test:old-browsers` pass. The first one runs the tests of the library in Chromium, Firefox and WebKit. The size check passes; give the size before and after. `pnpm test:package` passes: the packed packages install and work in the small test project. |
| Site | `apps/docs/`, `docs/site/`, `examples/` | `pnpm test:affected` passes. On the built site, each changed page works at 390 and 1440 px, in light and dark. There are no console errors, failed requests, horizontal scrolling or accessibility violations. Look at the screenshots. |
| Benchmark | `benchmarks/` | A full run ends. The results of all libraries are equal at the end of each case, and no number is impossible. Recorded results change only through `/benchmark`. |
| Tooling | `scripts/`, `.github/`, config files | The command runs one time on correct input and one time on incorrect input. A workflow has a green run on the branch. |
| Agent files | `AGENTS.md`, `.claude/`, `docs/agents/` | A new subagent gets a realistic request and writes its plan, without doing the work. The plan has the correct steps, files and stops. |

CI does the full run of the browser tests after the push. Its result goes in the pull request.

If a check of this table does not exist yet, look for the open issue that adds it. Do the check by hand if you can. Otherwise report it as not verified.
