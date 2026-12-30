/** The logic of `docs/public-api.md`. It gets and returns text, and reads no files. */
import { diff } from 'node:util';
import { parseSync } from 'rolldown/utils';

type Parsed = ReturnType<typeof parseSync>;
type Statement = Parsed['program']['body'][number];

const NEW_LINE = /\s*\n\s*/g;
/** The tag starts a line. In a sentence, it is only a word. */
const DEPRECATED = /^[\s*]*@deprecated\b([\s\S]*?)(?=^[\s*]*@|(?![\s\S]))/m;
const DECLARATION = /^(?:export|type|interface|declare) /;
const LINE_START = /\s*\n[\s*]*/g;

/** The declarations of an entry, in the sequence of their names. */
export interface Types {
  exported: string[];
  /** Declarations without an export. A change of one can still break the code of a user. */
  used: string[];
}

interface Declaration {
  name: string;
  /** The `@deprecated` before the declaration, or an empty text. */
  tag: string;
  text: string;
}

/** An empty text for an import, `export * from` or a statement with more than one declaration. */
function nameOf(node: Statement): string {
  const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
  if (declaration?.type === 'VariableDeclaration') {
    const [first, ...others] = declaration.declarations;
    return others.length === 0 && first?.id.type === 'Identifier' ? first.id.name : '';
  }
  const id = declaration && 'id' in declaration ? declaration.id : null;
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
  const others = new Set<Declaration>();
  /** The parts of `export { … }`, for declarations that have no `export` of their own. */
  const specifiers: { local: string; name: string; text: string }[] = [];
  const read = ({ start, end }: { start: number; end: number }) => code.slice(start, end);
  let end = 0;
  for (const node of program.body) {
    const text = textOf(code, comments, node.start, node.end);
    const tag = textOf(code, comments, end, node.start);
    const declaration = { name: nameOf(node) || text, tag, text };
    end = node.end;
    if (node.type !== 'ExportNamedDeclaration') {
      if (node.type.startsWith('Export')) exported.push(declaration);
      else others.add(declaration);
    } else if (node.declaration || node.source) {
      exported.push(declaration);
    } else {
      for (const specifier of node.specifiers) {
        const { local, exported: name } = specifier;
        specifiers.push({ local: read(local), name: read(name), text: read(specifier) });
      }
    }
  }
  const declarations = [...others];
  for (const { local, name, text } of specifiers) {
    const found = declarations.filter((declaration) => declaration.name === local);
    if (found.length > 0 && local === name) {
      for (const declaration of found) {
        others.delete(declaration);
        exported.push({ ...declaration, text: `export ${declaration.text}` });
      }
    } else {
      // A different name, an import, or a statement that also declares other values.
      exported.push({ name, tag: found[0]?.tag ?? '', text: `export { ${text} };` });
    }
  }
  return { exported: inSequence(exported), used: inSequence([...others]) };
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
  const lines: string[] = [];
  /** The equal lines that say where the next change is: the entry and the declaration. */
  let place: string[] = [];
  for (const [operation, line] of diff(file.split('\n'), current.split('\n'))) {
    if (operation !== 0) {
      lines.push(...place, `${operation > 0 ? '-' : '+'} ${line}`);
      place = [];
    } else if (line.startsWith('## ')) {
      place = [`  ${line}`];
    } else if (DECLARATION.test(line)) {
      place = [...place.filter((item) => item.startsWith('  ## ')), `  ${line}`];
    }
  }
  return [
    'docs/public-api.md does not agree with the code:',
    ...lines,
    'If you want this change of the public API, run `pnpm api:update` and commit the file.',
  ].join('\n');
}
