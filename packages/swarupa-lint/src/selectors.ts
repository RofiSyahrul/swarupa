import { basename, dirname, extname, resolve } from 'node:path';
import type {
  Argument,
  ArrowFunctionExpression,
  CallExpression,
  Function as NamedFunction,
  ParamPattern,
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

type FunctionNode = NamedFunction | ArrowFunctionExpression;

/** What a name in the script means. It is undefined for a name of other code. */
interface Meaning {
  /** The function that gets the context. The rule checks its calls only if it is a setup. */
  owner: FunctionNode;
  /** The name of a lookup function, or null for the context itself. */
  lookup: string | null;
}
type Names = Map<string, Meaning | undefined>;

/** Add the names that `pattern` makes. `owner` gets the context that the pattern receives. */
function addNames(names: Names, pattern: ParamPattern | null, owner?: FunctionNode) {
  if (pattern?.type === 'Identifier') {
    names.set(pattern.name, owner && { owner, lookup: null });
  }
  if (pattern?.type !== 'ObjectPattern') return;
  for (const property of pattern.properties) {
    if (property.type !== 'Property' || property.value.type !== 'Identifier') continue;
    const lookup = property.key.type === 'Identifier' ? property.key.name : '';
    names.set(property.value.name, owner && LOOKUPS.has(lookup) ? { owner, lookup } : undefined);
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
    /** The setups, and the names of the setups that are not in the call. */
    const setups = new Set<unknown>();
    const functionNames = new Map<unknown, string>();
    /** A setup can come after its use, so these checks wait for the end of the script. */
    const waiting: { owner: FunctionNode; check: () => void }[] = [];
    /** The names of each function around the current node. The names of the file come first. */
    const scopes: Names[] = [new Map()];
    const meaningOf = (name: string) => scopes.findLast((names) => names.has(name))?.get(name);

    const enterFunction = (node: FunctionNode) => {
      if (node.type !== 'ArrowFunctionExpression' && node.id) {
        functionNames.set(node, node.id.name);
      }
      const names: Names = new Map();
      const [first, ...others] = node.params as ParamPattern[];
      for (const param of others) addNames(names, param);
      addNames(names, first ?? null, node);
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
        const files = `${basename(path)}${extname(path) === '.astro' ? ' or the .astro files that it imports' : ''}`;
        const message = `"${selector.replaceAll(DYNAMIC, '…')}" has ${name}, which is not in ${files}.`;
        context.report({ node: argument ?? node, message });
      }
    };

    return {
      Program(node) {
        imports = importsOf(node);
        markup = readMarkup(path);
        for (const message of markup.problems) context.report({ node, message });
      },
      'Program:exit'() {
        for (const { owner, check } of waiting) {
          if (setups.has(owner) || setups.has(functionNames.get(owner))) check();
        }
      },
      FunctionDeclaration: enterFunction,
      FunctionExpression: enterFunction,
      ArrowFunctionExpression: enterFunction,
      'FunctionDeclaration:exit': leaveFunction,
      'FunctionExpression:exit': leaveFunction,
      'ArrowFunctionExpression:exit': leaveFunction,
      VariableDeclarator({ id, init }) {
        if (id.type === 'Identifier' && init) functionNames.set(init, id.name);
        const source = init?.type === 'Identifier' ? meaningOf(init.name) : undefined;
        const owner = source?.lookup === null ? source.owner : undefined;
        addNames(scopes.at(-1) as Names, id, owner);
      },
      CallExpression(node) {
        const { callee } = node;
        if (callee.type === 'Identifier') {
          const imported = imports.get(callee.name) ?? '';
          const setup = node.arguments[SETUPS[imported] ?? -1];
          if (setup) setups.add(setup.type === 'Identifier' ? setup.name : setup);
          if (imported === 'delegate') check('delegate', node, DELEGATE_SELECTOR);
          const { owner, lookup } = meaningOf(callee.name) ?? {};
          if (owner && lookup) waiting.push({ owner, check: () => check(lookup, node, 0) });
          return;
        }
        if (callee.type !== 'MemberExpression' || callee.object.type !== 'Identifier') return;
        if (callee.property.type !== 'Identifier' || callee.computed) return;
        const { name } = callee.property;
        const { owner, lookup } = meaningOf(callee.object.name) ?? {};
        if (!owner || lookup !== null || !LOOKUPS.has(name)) return;
        waiting.push({ owner, check: () => check(name, node, 0) });
      },
    };
  },
};
