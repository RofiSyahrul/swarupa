/** Read the names that a selector can have from `.astro` or `.html` markup. */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, extname } from 'node:path';
import { parse } from '@astrojs/compiler-rs';
import type { ImportDeclaration, JSXOpeningElement, TemplateElement } from 'oxc-parser';
import { type DefaultTreeAdapterTypes, parseFragment, parse as parsePage } from 'parse5';

const HTML_TAG = /^[a-z]/;
const WORD = /[\w-]+/g;
const PAGE_TAGS = new Set(['html', 'head', 'body']);

interface AnyNode {
  type: string;
  [property: string]: unknown;
}

export interface Markup {
  /** Each name has the form of `namesOfTag()`. */
  names: Set<string>;
  /** The reasons why `names` is not complete. */
  problems: string[];
}

const isNode = (value: unknown): value is AnyNode =>
  typeof value === 'object' && value !== null && 'type' in value;

/** The node and all nodes in it. */
function* nodesIn(value: unknown): Generator<AnyNode> {
  if (isNode(value)) yield value;
  if (typeof value !== 'object' || value === null) return;
  for (const child of Object.values(value)) yield* nodesIn(child);
}

/** The text of a node, if it has one. The keys of an object are also texts, for `class:list`. */
const textOf: Record<string, (node: AnyNode) => unknown> = {
  Literal: ({ value }) => value,
  TemplateElement: ({ value }) => (value as TemplateElement['value']).cooked,
  Property: ({ key }) => (key as AnyNode).name,
};

function wordsOf(value: unknown): string[] {
  return [...nodesIn(value)].flatMap((node) => {
    const text = textOf[node.type]?.(node);
    return typeof text === 'string' ? (text.match(WORD) ?? []) : [];
  });
}

/** The names of one tag, in the form of a selector: `<p>`, `.now`, `#goal`, `[href]`. */
function namesOfTag({ name: tagName, attributes }: JSXOpeningElement): string[] {
  const tag = tagName.type === 'JSXIdentifier' ? tagName.name : '';
  // A property of an Astro component is not an attribute on the page. Its class usually is.
  const isHtml = HTML_TAG.test(tag);
  const names = isHtml ? [`<${tag}>`] : [];
  for (const attribute of attributes) {
    if (attribute.type !== 'JSXAttribute') continue;
    const name =
      attribute.name.type === 'JSXIdentifier'
        ? attribute.name.name
        : `${attribute.name.namespace.name}:${attribute.name.name.name}`;
    if (isHtml) names.push(`[${name}]`);
    if (isHtml && name === 'id') names.push(...wordsOf(attribute.value).map((id) => `#${id}`));
    if (name === 'class' || name === 'class:list') {
      names.push(...wordsOf(attribute.value).map((className) => `.${className}`));
    }
  }
  return names;
}

interface File {
  names: string[];
  /** The other files that have a part of the markup. */
  imports: string[];
  error?: string | undefined;
}

function readAstro(code: string): File {
  const { ast, diagnostics } = parse(code);
  const error = diagnostics.find(({ severity }) => severity === 'error');
  const names = [...nodesIn(ast.body)]
    .filter(({ type }) => type === 'JSXOpeningElement')
    .flatMap((node) => namesOfTag(node as unknown as JSXOpeningElement));
  const imports = [...nodesIn(ast.frontmatter)]
    .filter(({ type }) => type === 'ImportDeclaration')
    .map((node) => (node as unknown as ImportDeclaration).source.value)
    .filter((source) => source.endsWith('.astro'));
  return { names, imports, error: error?.text };
}

function* elementsIn(
  node: DefaultTreeAdapterTypes.ParentNode,
): Generator<DefaultTreeAdapterTypes.Element> {
  for (const child of node.childNodes) {
    if (!('tagName' in child)) continue;
    yield child;
    yield* elementsIn('content' in child ? child.content : child);
  }
}

/** Reads HTML as a browser does. It thus has no syntax errors. */
function readHtml(code: string): File {
  const options = { sourceCodeLocationInfo: true };
  const page = parsePage(code, options);
  // The parser adds elements such as <body> and <tbody>. They have no position in the file.
  const isInFile = ({ sourceCodeLocation }: DefaultTreeAdapterTypes.Element) =>
    Boolean(sourceCodeLocation);
  // A page loses a table row that is outside a table, and a fragment loses the tag <body>.
  const isPage = [...elementsIn(page)].some(
    (element) => PAGE_TAGS.has(element.tagName) && isInFile(element),
  );
  const tree = isPage ? page : parseFragment(code, options);
  const names = [...elementsIn(tree)].filter(isInFile).flatMap(({ tagName, attrs }) => [
    `<${tagName}>`,
    ...attrs.flatMap(({ name, prefix, value }) => {
      const words = value.match(WORD) ?? [];
      return [
        `[${prefix ? `${prefix}:` : ''}${name}]`,
        ...(name === 'id' ? words.map((id) => `#${id}`) : []),
        ...(name === 'class' ? words.map((className) => `.${className}`) : []),
      ];
    }),
  ]);
  return { names, imports: [] };
}

const READERS: Record<string, (code: string) => File> = { '.astro': readAstro, '.html': readHtml };

/** Node finds the file in the same way as an import, so `imports` in `package.json` works. */
function resolveImport(from: string, source: string): string | null {
  try {
    return createRequire(from).resolve(source);
  } catch {
    return null;
  }
}

/** The names in `path`, and in each `.astro` file that it imports, at any depth. */
export function readMarkup(path: string): Markup {
  const names = new Set<string>();
  const problems: string[] = [];
  const read = READERS[extname(path)];
  if (!read) {
    const message = `This rule reads only .astro and .html markup, not ${basename(path)}`;
    return { names, problems: [message] };
  }
  if (!existsSync(path)) {
    return { names, problems: [`The markup of this script is missing: ${basename(path)}`] };
  }
  const paths = new Set([path]);
  // The loop also visits the paths that it adds.
  for (const current of paths) {
    const file = basename(current);
    const markup = read(readFileSync(current, 'utf8'));
    if (markup.error) problems.push(`${file} has a syntax error: ${markup.error}`);
    for (const name of markup.names) names.add(name);
    for (const source of markup.imports) {
      const target = resolveImport(current, source);
      if (target) paths.add(target);
      else {
        problems.push(
          `${file} imports "${source}", which this rule cannot find. Use a relative path, or "imports" in package.json.`,
        );
      }
    }
  }
  return { names, problems };
}
