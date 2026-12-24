# Swarupa

A tiny UI framework for HTML that the server renders. The name is Sanskrit for "one's own form". The HTML keeps its form, and the script adds only the behavior.

```html
<save-button><button>Save</button></save-button>
```

```ts
import { define, on } from 'swarupa';

define('save-button', ({ host, get }) => {
  on(get('button'), 'click', () => host.classList.add('saved'));
});
```

**Status:** before the first release. The package is not on npm yet. The open issues and milestones show the plan.

## Development

You need Node 24 and pnpm 11.

```sh
pnpm install
pnpm check
```

`AGENTS.md` has the map of the repo and the workflow. `docs/adr/` has the reasons for the design.

## License

[MIT](LICENSE)
