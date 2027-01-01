import { markupOf } from '#lib/examples.ts';

const FILE = /\/examples\/([^/]+)\/([^/]+)$/;
const SCRIPT = /\.ts$/;

interface ExampleFile {
  name: string;
  lang: 'ts' | 'html' | 'css';
  code: string;
}

/** The files of an example in the sequence of the tabs. A key of `sources` is the path of a file. */
export function readExample(name: string, sources: Record<string, string>) {
  const own = new Map(
    Object.entries(sources).flatMap(([path, code]) => {
      const [, example, file = ''] = FILE.exec(path) ?? [];
      return example === name ? [[file, code.trim()] as const] : [];
    }),
  );
  const need = (file: string) => {
    const code = own.get(file);
    if (code === undefined) throw new Error(`examples/${name}/${file} is missing`);
    return code;
  };
  const scripts = new Set([`${name}.ts`, ...[...own.keys()].filter((file) => SCRIPT.test(file))]);
  const files: ExampleFile[] = [
    ...[...scripts].map((file) => ({ name: file, lang: 'ts' as const, code: need(file) })),
    { name: 'index.html', lang: 'html', code: need('index.html') },
  ];
  const css = own.get(`${name}.css`);
  if (css !== undefined) files.push({ name: `${name}.css`, lang: 'css', code: css });
  return { html: markupOf(need('index.html')), files };
}
