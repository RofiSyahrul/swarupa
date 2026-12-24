#!/bin/sh
# Format the file that the agent edited. A file that Biome does not know is ignored.
cd "$CLAUDE_PROJECT_DIR" || exit 0
file=$(jq -r '.tool_input.file_path // empty')
[ -x node_modules/.bin/biome ] || exit 0
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*) node_modules/.bin/biome format --write --files-ignore-unknown=true --no-errors-on-unmatched "$file" >/dev/null 2>&1 ;;
esac
exit 0
