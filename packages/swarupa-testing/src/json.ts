function toJson(name: string, data: unknown): string {
  let cause: unknown;
  try {
    // The result is undefined for a function and for undefined.
    const text = JSON.stringify(data) as string | undefined;
    if (text !== undefined) return text;
  } catch (error) {
    cause = error;
  }
  throw new Error(`JSON cannot have the data "${name}"`, { cause });
}

/** The script tag with `data` that `getJson(root, name)` reads. Put it in the HTML of `mount()`. */
export function json(name: string, data: unknown): string {
  // The HTML parser changes a plain carriage return into a line feed.
  const attribute = name
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('\r', '&#13;');
  // Without `<`, no text in the data can end the script tag.
  const text = toJson(name, data).replaceAll('<', '\\u003c');
  return `<script type="application/json" data-json="${attribute}">${text}</script>`;
}
