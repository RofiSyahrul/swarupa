import { basename, dirname, resolve } from 'node:path';
import type {
  Argument,
  ArrowFunctionExpression,
  CallExpression,
  Function as FunctionNode,
  ObjectPattern,
  Program,
} from 'oxc-parser';
import { type Markup, readMarkup } from './markup.ts';
import { DYNAMIC, namesInSelector } from './selector-names.ts';
import type { Rule } from './types.ts';

/** The functions of a context. The selector is their first argument. */
const LOOKUPS = new Set(['get', 'query', 'queryAll']);
/** The position of the selector in the arguments of `delegate()`. */
const DELEGATE_SELECTOR = 2;
/** The position of the setup in the arguments. The first parameter of a setup is its context. */
const SETUPS: Record<string, number> = { define: 1, each: 3 };

const SCRIPT_EXTENSION = /(?:\.client)?\.[cm]?[jt]s$/;

/** The path of the markup for `script`. `pattern` can have `{dir}` and `{name}`. */
function markupPath(pattern: string, script: string, cwd: string): string {
  const parts: Record<string, string> = {
    '{dir}': dirname(script),
    '{name}': basename(script).replace(SCRIPT_EXTENSION, ''),
  };
  const path = Object.entries(parts).reduce(
    (result, [part, value]) => result.replaceAll(part, () => value),
    pattern,
  );
  return resolve(cwd, path);
}

/** The text of a selector. It is undefined when the argument is not a text. */
function selectorOf(node: Argument | undefined): string | undefined {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node?.type !== 'TemplateLiteral') return undefined;
  const text = node.quasis.map(({ value }) => value.cooked ?? '').join(DYNAMIC);
  return text === DYNAMIC ? undefined : text;
}

/** The names that `import { … } from 'swarupa'` makes, with the name of the export. */
function importsOf({ body }: Program): Map<string, string> {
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

/** The name of a lookup function, or `context` for a full context. */
type Meaning = string;
const CONTEXT: Meaning = 'context';

function addLookups(names: Map<string, Meaning>, { properties }: ObjectPattern) {
  for (const property of properties) {
    if (property.type !== 'Property' || property.key.type !== 'Identifier') continue;
    const { key, value } = property;
    if (value.type === 'Identifier' && LOOKUPS.has(key.name)) names.set(value.name, key.name);
  }
}

export const selectors: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Use only selectors that match the markup of the component.' },
    schema: [
      {
        type: 'object',
        properties: { markup: { type: 'string' } },
        required: ['markup'],
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const [options] = context.options as [{ markup: string }?];
    if (!options) throw new Error('selectors needs the option { markup: "{dir}/{name}.astro" }');
    const path = markupPath(options.markup, context.filename, context.cwd);

    let markup: Markup;
    let imports = new Map<string, string>();
    const setups = new Set<unknown>();
    /** What a name means, for each function around the current node. The file is the first. */
    const scopes = [new Map<string, Meaning>()];
    const meaningOf = (name: string) => scopes.findLast((names) => names.has(name))?.get(name);

    const enterFunction = (node: FunctionNode | ArrowFunctionExpression) => {
      const names = new Map<string, Meaning>();
      const [first] = node.params;
      if (first?.type === 'ObjectPattern') addLookups(names, first);
      if (first?.type === 'Identifier' && setups.has(node)) names.set(first.name, CONTEXT);
      scopes.push(names);
    };
    const leaveFunction = () => {
      scopes.pop();
    };

    const check = (call: string, node: CallExpression, position: number) => {
      const argument = node.arguments[position];
      const selector = selectorOf(argument);
      if (selector === undefined) {
        const message = `Write the selector of ${call}() as a text in the call, so that this rule can read it.`;
        context.report({ node: argument ?? node, message });
        return;
      }
      // Without the full markup, each name could look wrong.
      if (markup.problems.length > 0) return;
      for (const name of namesInSelector(selector)) {
        if (markup.names.has(name)) continue;
        const message = `"${selector.replaceAll(DYNAMIC, '…')}" has ${name}, which is not in ${basename(path)} or the .astro files that it imports.`;
        context.report({ node: argument ?? node, message });
      }
    };

    return {
      Program(node) {
        imports = importsOf(node);
        markup = readMarkup(path);
        for (const message of markup.problems) context.report({ node, message });
      },
      FunctionDeclaration: enterFunction,
      FunctionExpression: enterFunction,
      ArrowFunctionExpression: enterFunction,
      'FunctionDeclaration:exit': leaveFunction,
      'FunctionExpression:exit': leaveFunction,
      'ArrowFunctionExpression:exit': leaveFunction,
      VariableDeclarator({ id, init }) {
        if (id.type !== 'ObjectPattern' || init?.type !== 'Identifier') return;
        if (meaningOf(init.name) === CONTEXT) addLookups(scopes.at(-1) as Map<string, Meaning>, id);
      },
      CallExpression(node) {
        const { callee } = node;
        if (callee.type === 'Identifier') {
          const imported = imports.get(callee.name) ?? '';
          const setup = node.arguments[SETUPS[imported] ?? -1];
          if (setup) setups.add(setup);
          if (imported === 'delegate') check('delegate', node, DELEGATE_SELECTOR);
          const lookup = meaningOf(callee.name);
          if (lookup && lookup !== CONTEXT) check(lookup, node, 0);
          return;
        }
        if (callee.type !== 'MemberExpression' || callee.object.type !== 'Identifier') return;
        if (callee.property.type !== 'Identifier' || callee.computed) return;
        const { name } = callee.property;
        if (LOOKUPS.has(name) && meaningOf(callee.object.name) === CONTEXT) check(name, node, 0);
      },
    };
  },
};
