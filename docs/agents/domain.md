# Domain docs

This repo has one context.

- [`GLOSSARY.md`](../../GLOSSARY.md) has the words. Use them in issues, specs, tests and code, and not the words after "Avoid". If a concept has no word, propose one with `domain-modeling`.
- [`docs/adr/`](../adr/) has the decisions. Read the ADRs of the area before you change it. The next ADR has the next number.

If your work contradicts an ADR, say so and stop: "This contradicts ADR 0007, because…". The user decides. A new ADR then replaces the old one. The old one gets a line at its top: "Superseded by ADR NNNN".

Write an ADR only when all three are true: the decision is hard to reverse, a reader will ask why, and there was a real alternative. All other decisions of an issue go in its spec.
