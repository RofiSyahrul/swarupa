# Security

## Report a problem

Do not open an issue or a pull request for a security problem, because everyone can read them.

1. Open the [private form](https://github.com/RofiSyahrul/swarupa/security/advisories/new) of GitHub. You need a GitHub account.
2. Say which package and version has the problem, and what an attacker can do.
3. Add the steps or a small page that shows the problem.

Only you and the maintainer can read the report. The maintainer answers in the same place.

## What to expect

- Only the newest release gets a fix. Before the first release, this is the branch `main`.
- There is no promise of a time, because one person maintains Swarupa.
- After the fix, the maintainer publishes an advisory. It names you, if you want that.

## What is a security problem

A security problem is a way to make Swarupa run code that is not from the page or its scripts. An example is text in `bindText()` that runs as HTML.

Swarupa trusts the HTML of your server and the code of your components. A page that renders the input of a user without escaping has a security problem of its own.
