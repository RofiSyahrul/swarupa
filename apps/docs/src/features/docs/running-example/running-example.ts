const PLACE = /<doc-example data-name="([^"]+)">([\s\S]*?)<\/doc-example>/g;

interface ExampleFile {
  name: string;
  lang: string;
  code: string;
}

/** A part of a page: HTML from the Markdown, or an example with the HTML of its name. */
type PagePart = { html: string } | { name: string; title: string };

/** The files of an example in the sequence of the tabs. A key of `sources` is the path of a file. */
export function readExample(name: string, sources: Record<string, string>) {
  const read = (file: string) =>
    Object.entries(sources)
      .find(([path]) => path.endsWith(`/examples/${name}/${file}`))?.[1]
      .trim();
  const need = (file: string) => {
    const code = read(file);
    if (code === undefined) throw new Error(`examples/${name}/${file} is missing`);
    return code;
  };
  const files: ExampleFile[] = [
    { name: `${name}.ts`, lang: 'ts', code: need(`${name}.ts`) },
    { name: 'index.html', lang: 'html', code: need('index.html') },
  ];
  const css = read(`${name}.css`);
  if (css !== undefined) files.push({ name: `${name}.css`, lang: 'css', code: css });
  return { html: need('index.html'), files };
}

/** The Markdown plugin leaves a `<doc-example>` where an example must be. */
export function splitExamples(html: string): PagePart[] {
  const parts: PagePart[] = [];
  let end = 0;
  for (const { 0: place, 1: name = '', 2: title = '', index } of html.matchAll(PLACE)) {
    parts.push({ html: html.slice(end, index) }, { name, title });
    end = index + place.length;
  }
  parts.push({ html: html.slice(end) });
  return parts.filter((part) => !('html' in part) || part.html);
}

/** The addresses of the CSS for the examples on a page. A key of `sheets` is the path of a file. */
export const stylesOf = (parts: PagePart[], sheets: Record<string, string>) =>
  Object.entries(sheets)
    .filter(([path]) =>
      parts.some(
        (part) => 'name' in part && path.endsWith(`/examples/${part.name}/${part.name}.css`),
      ),
    )
    .map(([, address]) => address);

const STEPS = new Map<string, (index: number, count: number) => number>([
  ['ArrowLeft', (index, count) => (index - 1 + count) % count],
  ['ArrowRight', (index, count) => (index + 1) % count],
  ['Home', () => 0],
  ['End', (_, count) => count - 1],
]);

/** The tab that a key selects, or undefined for another key. */
export const tabAfter = (key: string, index: number, count: number) =>
  STEPS.get(key)?.(index, count);
