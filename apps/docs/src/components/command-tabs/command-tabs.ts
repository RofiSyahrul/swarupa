/** The commands of the documentation, for each package manager. The Markdown has only the one for npm. */

const PACKAGE_MANAGER = /(?:^|\s)(?:npm|npx|pnpm|yarn)(?:\s|$)/;
const INSTALL = /^npm install (--save-dev )?([^-\s;|&][^\s;|&]*(?: [^-\s;|&][^\s;|&]*)*)$/;
/** `npx` also downloads a program, such as `create-astro@latest`. The other two only run an installed one. */
const RUN = /^npx (?!create-)([^-\s;|&][^\s;|&@]*(?: [^;|&]*)?)$/;
const AND = ' && ';

export const MANAGERS = ['npm', 'pnpm', 'yarn'] as const;
type Commands = Record<(typeof MANAGERS)[number], string>;

export const hasPackageManager = (text: string): boolean => PACKAGE_MANAGER.test(text);

function convertCommand(npm: string): Commands {
  const [, isDev, packages] = INSTALL.exec(npm) ?? [];
  if (packages) {
    return {
      npm,
      pnpm: `pnpm add ${isDev ? '--save-dev ' : ''}${packages}`,
      yarn: `yarn add ${isDev ? '--dev ' : ''}${packages}`,
    };
  }
  const [, program] = RUN.exec(npm) ?? [];
  if (program) return { npm, pnpm: `pnpm exec ${program}`, yarn: `yarn ${program}` };
  throw new Error(`The site cannot change "${npm}" for pnpm and yarn`);
}

/** The same commands for each package manager. `text` has one line of npm commands or more. */
export function convertCommands(text: string): Commands {
  const lines = text.split('\n').map((line) => line.split(AND).map(convertCommand));
  const join = (manager: keyof Commands) =>
    lines.map((line) => line.map((command) => command[manager]).join(AND)).join('\n');
  return { npm: join('npm'), pnpm: join('pnpm'), yarn: join('yarn') };
}
