import { markupOf } from '#lib/examples.ts';

interface ExampleFile {
  name: string;
  lang: 'ts' | 'html' | 'css';
  code: string;
}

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
  return { html: markupOf(need('index.html')), files };
}
