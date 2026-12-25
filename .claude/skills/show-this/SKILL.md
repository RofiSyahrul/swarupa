---
name: show-this
description: Explain a topic with visuals, as a diagram in the chat or as an HTML page. Use when the user asks to see something, or when another skill says so.
---

# Show this

Explain the current topic with the smallest visual that makes the main point clear. Use real names and numbers. Put each visual next to the short text that it supports.

## Select the form

1. **Another skill asks for a page, or the user does:** make an HTML page. Read [`page.md`](page.md).
2. **A layout, a comparison, or too much for one diagram:** make an HTML page too.
3. **All other questions:** answer in the chat, with one or two of these forms.

| The point | The form in the chat |
|---|---|
| Logic | Pseudocode |
| The sequence of calls | A call tree |
| The parts of a page | An element tree, with the components |
| The files and their work | A file tree, with a comment for each important file |
| Messages between parts, or states | A Mermaid diagram |
| A change of one of these | The same form as a `diff` |
| Code that the user will copy | The full code block |

Leave out each call, file and state that does not help to answer the question.

## Credit

The idea and the forms come from `show-me` in [humanlayer/skills](https://github.com/humanlayer/skills). [`LICENSE`](LICENSE) has their MIT notice.
