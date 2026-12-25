import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'rolldown';

const ENTRY = 'benchmark-entry';
const OWN_NAME = 'swarupa-benchmarks';

/** The package that has the file, as `<name>@<version>`. This package has none. A folder in a package can have a `package.json` without a name. */
function packageOf(file: string): string | undefined {
  for (let folder = dirname(file); folder !== dirname(folder); folder = dirname(folder)) {
    const path = join(folder, 'package.json');
    if (!existsSync(path)) continue;
    const { name, version } = JSON.parse(readFileSync(path, 'utf8'));
    if (name === OWN_NAME) return undefined;
    if (name && version) return `${name}@${version}`;
  }
  return undefined;
}

/** Bundle and minify `source` for production. */
async function buildCode(source: string) {
  const { output } = await build({
    input: ENTRY,
    write: false,
    platform: 'browser',
    transform: { target: 'es2022', define: { 'process.env.NODE_ENV': '"production"' } },
    output: { format: 'esm', minify: true, comments: false },
    plugins: [
      {
        name: ENTRY,
        resolveId: (id) => (id === ENTRY ? id : null),
        load: (id) => (id === ENTRY ? source : null),
      },
    ],
  });
  return output[0];
}

const quote = (file: string) => JSON.stringify(file);

/** The code of a page with the library in `folder`, and the packages in it. */
export async function bundle(folder: string) {
  const { code, moduleIds } = await buildCode(
    `import * as library from ${quote(join(folder, 'index.ts'))};
     import { createPage } from ${quote(join(import.meta.dirname, 'page.ts'))};
     globalThis.benchmark = createPage(library);`,
  );
  const packages = new Set(moduleIds.filter(isAbsolute).map(packageOf));
  return { code, packages: [...packages].filter((one) => one !== undefined).sort() };
}

/** The bytes of the components in `folder` and the library code that they use, with gzip. */
export async function measureSize(folder: string): Promise<number> {
  const { code } = await buildCode(`export * from ${quote(join(folder, 'index.ts'))};`);
  return gzipSync(code).length;
}
