/** ADR 0008 sets this limit. */
const LIMIT = 5120;

const format = (bytes: number) => bytes.toLocaleString('en-US');

/** Is the full browser code small enough? The message has its size in both cases. */
export function checkSize(bytes: number): { ok: boolean; message: string } {
  const message = `swarupa has ${format(bytes)} bytes, minified, with gzip. It must have less than ${format(LIMIT)}.`;
  return { ok: bytes < LIMIT, message };
}

/** The Markdown table for the summary of a CI run. */
export function compareSizes({ base, current }: { base: number; current: number }): string {
  const difference = (current - base).toLocaleString('en-US', { signDisplay: 'exceptZero' });
  return [
    '| Code | Size, minified, with gzip |',
    '|---|---|',
    `| \`main\` before this change | ${format(base)} bytes |`,
    `| This change | ${format(current)} bytes (${difference}) |`,
  ].join('\n');
}
