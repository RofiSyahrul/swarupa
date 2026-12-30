import { join } from 'node:path';
import type { InputOptions } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const PACKAGE_NAME = /^[^./]/;

/** The dependencies of a package stay imports. */
export const externalPackages = { external: PACKAGE_NAME } satisfies InputOptions;

export const tsconfigOf = (packageFolder: string) => join(packageFolder, 'tsconfig.json');

/** The settings of a build with only types. The check of the public API uses them too. */
export const typesOnly = (packageFolder: string) =>
  ({
    ...externalPackages,
    cwd: packageFolder,
    plugins: [dts({ cwd: packageFolder, tsconfig: tsconfigOf(packageFolder), dtsOnly: true })],
  }) satisfies InputOptions;
