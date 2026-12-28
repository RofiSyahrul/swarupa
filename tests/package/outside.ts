/** A project outside the repo that installs the packed packages. */
import { spawnSync } from 'node:child_process';
import { cpSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

const repo = join(import.meta.dirname, '..', '..');

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
};

/**
 * The tests read the output, so it must have no colors. With `NODE_TEST_CONTEXT`, Node does not run
 * the tests of the project, because this is also a test run.
 */
const { FORCE_COLOR: _, NODE_TEST_CONTEXT: __, ...environment } = process.env;
const env = { ...environment, NO_COLOR: '1' };

export interface Result {
  ok: boolean;
  output: string;
}

/** Run a command. The output has both streams, because each tool writes its problems to a different one. */
export function run(cwd: string, command: string, args: string[]): Result {
  const options = { cwd, encoding: 'utf8', env, timeout: 120_000 } as const;
  const { error, status, stderr, stdout } = spawnSync(command, args, options);
  if (error)
    throw new Error(`${command} ${args.join(' ')} did not end:\n${stdout}${stderr}`, {
      cause: error,
    });
  return { ok: status === 0, output: `${stdout}${stderr}` };
}

function mustRun(cwd: string, command: string, args: string[]) {
  const { ok, output } = run(cwd, command, args);
  if (!ok) throw new Error(`${command} ${args.join(' ')} failed:\n${output}`);
}

/** Run a development tool of this repo. */
export const runTool = (command: string, args: string[]) =>
  run(repo, join(repo, 'node_modules', '.bin', command), args);

export interface Outside {
  /** The folder of the project. */
  root: string;
  /** The path of the packed file of each package. */
  packed: Record<string, string>;
  /** Run a command that the project installed. */
  runBin(command: string, args: string[], folder?: string): Result;
  /** Install one more package, for example `name@^1.0.0`. */
  install(name: string): void;
  remove(): void;
}

/** The release tests the files that it stages. Without this folder, the test packs the packages. */
const { PACKED_FOLDER } = process.env;

/** The number of the version follows the name, because `swarupa-lint` also starts with `swarupa-`. */
function findPacked(name: string, folder: string): string | undefined {
  const files = globSync(`${name}-[0-9]*.tgz`, { cwd: folder });
  if (files.length > 1) throw new Error(`${folder} has ${files.length} packed files of ${name}`);
  return files[0] && resolve(folder, files[0]);
}

function pack(name: string, folder: string): string {
  mkdirSync(folder);
  mustRun(join(repo, 'packages', name), 'pnpm', ['pack', '--pack-destination', folder]);
  const file = findPacked(name, folder);
  if (!file) throw new Error(`pnpm pack made no file for ${name}`);
  return file;
}

/** The release packs only the packages that are not on npm yet. The test packs the others itself. */
function findOrPackAll(names: string[], temporary: string): Record<string, string> {
  if (PACKED_FOLDER && !names.some((name) => findPacked(name, PACKED_FOLDER)))
    throw new Error(`PACKED_FOLDER has no packed file: ${PACKED_FOLDER}`);
  return Object.fromEntries(
    names.map((name) => {
      const existing = PACKED_FOLDER && findPacked(name, PACKED_FOLDER);
      return [name, existing || pack(name, join(temporary, `packed-${name}`))];
    }),
  );
}

/**
 * Pack the packages, or take the files from `PACKED_FOLDER`. Copy the test project to a temporary
 * folder, and install the packed files there.
 */
export function createOutside(names: string[]): Outside {
  const temporary = mkdtempSync(join(tmpdir(), 'swarupa-package-'));
  const remove = () => rmSync(temporary, { recursive: true, force: true });
  try {
    const packed = findOrPackAll(names, temporary);
    const root = join(temporary, 'project');
    cpSync(join(import.meta.dirname, 'project'), root, {
      recursive: true,
      filter: (path) => !path.includes(`${sep}node_modules`),
    });
    mustRun(root, 'pnpm', ['add', '--save-dev', ...Object.values(packed)]);
    const runBin: Outside['runBin'] = (command, args, folder = '.') =>
      run(join(root, folder), join(root, 'node_modules', '.bin', command), args);
    const install = (name: string) => mustRun(root, 'pnpm', ['add', '--save-dev', name]);
    return { root, packed, runBin, install, remove };
  } catch (error) {
    remove();
    throw error;
  }
}

/** Serve the files of `root`. As on a CDN, `/cdn/<package>` is the file in its field `unpkg`. */
export async function serve(root: string): Promise<{ server: Server; url: string }> {
  const findFile = (pathname: string) => {
    if (!pathname.startsWith('/cdn/')) return join(root, pathname);
    const folder = join(root, 'node_modules', pathname.slice('/cdn/'.length));
    return join(folder, JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')).unpkg);
  };
  const server = createServer((request, response) => {
    try {
      const file = findFile(new URL(request.url ?? '/', 'http://localhost').pathname);
      const content = readFileSync(file);
      response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('The server has no port');
  return { server, url: `http://127.0.0.1:${address.port}` };
}
