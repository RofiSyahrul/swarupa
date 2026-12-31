/** What a script imports from `swarupa`, and where its functions get a setup. */
import type { Program } from 'oxc-parser';

/** The position of the setup in the arguments. */
export const SETUPS: Record<string, number> = { define: 1, each: 3 };

/** The names that `import { … } from 'swarupa'` makes, with the name of the export. */
export function importsOf({ body }: Program): Map<string, string> {
  const imports = new Map<string, string>();
  for (const node of body) {
    if (node.type !== 'ImportDeclaration' || node.source.value !== 'swarupa') continue;
    for (const specifier of node.specifiers) {
      if (specifier.type !== 'ImportSpecifier' || specifier.imported.type !== 'Identifier')
        continue;
      imports.set(specifier.local.name, specifier.imported.name);
    }
  }
  return imports;
}
