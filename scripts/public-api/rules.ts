/** The logic of `docs/public-api.md`. It gets and returns text, and reads no files. */
import { diff } from 'node:util';
import { parseSync } from 'rolldown/utils';

type Parsed = ReturnType<typeof parseSync>;
type Statement = Parsed['program']['body'][number];

const NEW_LINE = /\s*\n\s*/g;
/** The tag starts a line. In a sentence, it is only a word. */
const DEPRECATED = /^[\s*]*@deprecated\b([\s\S]*?)(?=^[\s*]*@|(?![\s\S]))/m;
const LINE_START = /\s*\n[\s*]*/g;

/** The declarations of an entry, in the sequence of their names. */
export interface Types {
  exported: string[];
  /** Types that no code can import. A change of one can still break the code of a user. */
  used: string[];
}

interface Declaration {
  name: string;
  /** The `@deprecated` before the declaration, or an empty text. */
  tag: string;
  text: string;
}

function nameOf(node: Statement): string {
  const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
  const named =
    declaration?.type === 'VariableDeclaration' ? declaration.declarations[0] : declaration;
  const id = named && 'id' in named ? named.id : null;
  return id?.type === 'Identifier' ? id.name : '';
}

/** `@deprecated` with its text on one line, or an empty text for all other comments. */
function deprecatedTag(comment: string): string {
  const text = DEPRECATED.exec(comment)?.[1];
  if (text === undefined) return '';
  return `\n/** ${`@deprecated ${text.replace(LINE_START, ' ').trim()}`.trim()} */\n`;
}

/** The code from `start` to `end` on one line, without its comments. Only `@deprecated` stays. */
function textOf(code: string, comments: Parsed['comments'], start: number, end: number): string {
  let text = '';
  let position = start;
  const add = (until: number) => {
    text += code.slice(position, until).trim().replace(NEW_LINE, ' ');
  };
  for (const comment of comments) {
    if (comment.start < start || comment.end > end) continue;
    add(comment.start);
    text += deprecatedTag(comment.value) || ' ';
    position = comment.end;
  }
  add(end);
  return text.trim();
}

/** The sort is stable, so the overloads of a function keep their sequence. */
const inSequence = (declarations: Declaration[]) =>
  declarations
    .sort((a, b) => Number(a.name > b.name) - Number(a.name < b.name))
    .map(({ tag, text }) => (tag ? `${tag}\n${text}` : text));

/** Read the types that the build makes for one entry. */
export function readTypes(code: string): Types {
  const { program, comments, errors } = parseSync('types.d.ts', code);
  if (errors[0]) throw new Error(`The types have an error: ${errors[0].message}`);
  const exported: Declaration[] = [];
  const others: Declaration[] = [];
  /** The names in `export { … }`, for declarations that have no `export` of their own. */
  const names = new Set<string>();
  let end = 0;
  for (const node of program.body) {
    const text = textOf(code, comments, node.start, node.end);
    const tag = textOf(code, comments, end, node.start);
    // An import or `export * from` has no name of its own.
    const declaration = { name: nameOf(node) || text, tag, text };
    end = node.end;
    if (node.type !== 'ExportNamedDeclaration') {
      (node.type.startsWith('Export') ? exported : others).push(declaration);
    } else if (node.declaration || node.source) {
      exported.push(declaration);
    } else {
      for (const specifier of node.specifiers) {
        const local = code.slice(specifier.local.start, specifier.local.end);
        const name = code.slice(specifier.exported.start, specifier.exported.end);
        if (local === name) names.add(name);
        else {
          const text = `export { ${code.slice(specifier.start, specifier.end)} };`;
          exported.push({ name, tag: '', text });
        }
      }
    }
  }
  for (const declaration of others) {
    if (!names.has(declaration.name)) continue;
    exported.push({ ...declaration, text: `export ${declaration.text}` });
  }
  return {
    exported: inSequence(exported),
    used: inSequence(others.filter(({ name }) => !names.has(name))),
  };
}

interface Block {
  /** A sentence above the code. */
  text?: string;
  language: 'ts' | 'json';
  code: string;
}

export interface Section {
  title: string;
  blocks: Block[];
}

const INTRO = `# Public API

The public API of the three packages. \`pnpm api:update\` writes this file from the code, so do not edit it. A change in this file can break the code of users. [ADR 0016](adr/0016-stable-api.md) says which changes need a new major version.
`;

export function makeApi(sections: readonly Section[]): string {
  const parts = sections.map(({ title, blocks }) => {
    const content = blocks.map(
      ({ text, language, code }) =>
        `${text ? `${text}\n\n` : ''}\`\`\`${language}\n${code}\`\`\`\n`,
    );
    return `## \`${title}\`\n\n${content.join('\n') || 'This entry has no exports.\n'}`;
  });
  return [INTRO, ...parts].join('\n');
}

/** The error if the file is not equal to the API of the code, or null. */
export function compareApi(file: string, current: string): string | null {
  if (file === current) return null;
  const changes = diff(file.split('\n'), current.split('\n'))
    .filter(([operation]) => operation !== 0)
    .map(([operation, line]) => `${operation > 0 ? '-' : '+'} ${line}`);
  return [
    'docs/public-api.md does not agree with the code:',
    ...changes,
    'If you want this change of the public API, run `pnpm api:update` and commit the file.',
  ].join('\n');
}
