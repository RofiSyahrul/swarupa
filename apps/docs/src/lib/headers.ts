/** The HTTP headers of the site. The build, the Worker and the check after a deploy use them. */
const POLICY = [
  // Firefox uses this one for the prefetch of a page.
  "default-src 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  // GitHub gets the report of a problem on a page.
  "form-action 'self' https://github.com",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** The headers of each response. */
export const responseHeaders = ({ isPreview }: { isPreview: boolean }): Record<string, string> => ({
  'Content-Security-Policy': POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  // A text file cannot have a `<meta>` tag.
  ...(isPreview && { 'X-Robots-Tag': 'noindex' }),
});

const ruleOf = (path: string, headers: Record<string, string>) =>
  [path, ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)].join('\n');

/** The text of `_headers`. Cloudflare applies this file only to static files. */
export const headersFile = ({ site, isPreview }: { site: string; isPreview: boolean }) =>
  `${[
    ruleOf('/*', responseHeaders({ isPreview })),
    ruleOf('/*.md', {
      'Content-Type': 'text/markdown; charset=utf-8',
      // A search engine then prefers the HTML page.
      Link: `<${new URL('/', site)}:splat>; rel="canonical"`,
    }),
    ruleOf('/*.txt', { 'Content-Type': 'text/plain; charset=utf-8' }),
  ].join('\n\n')}\n`;
