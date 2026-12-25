import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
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

/** The code of a page with the library in `folder`, and the packages in it. */
export async function bundle(folder: string) {
  const page = join(import.meta.dirname, 'page.ts');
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
        load: (id) =>
          id === ENTRY
            ? `import * as library from ${JSON.stringify(join(folder, 'index.ts'))};
               import { createPage } from ${JSON.stringify(page)};
               globalThis.benchmark = createPage(library);`
            : null,
      },
    ],
  });
  const [{ code, moduleIds }] = output;
  const packages = new Set(moduleIds.filter(isAbsolute).map(packageOf));
  return { code, packages: [...packages].filter((one) => one !== undefined).sort() };
}
