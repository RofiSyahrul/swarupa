# Triage labels

An issue has one category label and one state label.

| Role | Label | Meaning |
|---|---|---|
| Category | `bug` | Something is broken. |
| Category | `enhancement` | A new feature or an improvement. This includes new docs, tools and benchmarks. |
| State | `needs-triage` | The user must evaluate the issue. |
| State | `needs-info` | The reporter must give more information. |
| State | `ready-for-agent` | The issue is complete. `/dev` can take it. |
| State | `ready-for-human` | Only a person can do the work, or the main decision is the user's. |
| State | `wontfix` | Nobody will do this work. |

Only the user moves an issue to `ready-for-agent` or `ready-for-human`. An agent does it only when the user approves the complete issue. "File an issue" is not an approval.
