/** The names of a script, and the functions that they mean. */
import {
  type ArrowFunctionExpression,
  type Function as NamedFunction,
  type Node,
  visitorKeys,
} from 'oxc-parser';

export type FunctionNode = NamedFunction | ArrowFunctionExpression;

/** The names that one block of code makes. */
export interface Names {
  /** The function of each name. It is undefined for a name of a different value. */
  own: Map<string, LocalFunction | undefined>;
  outer: Names | undefined;
}

export interface LocalFunction {
  node: FunctionNode;
  /** The names around the function. */
  names: Names;
}

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
/** They change the type or the look of an expression, and not its value. */
const WRAPPERS = new Set([
  'ParenthesizedExpression',
  'ChainExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
]);

export const isFunction = (node: Node): node is FunctionNode => FUNCTIONS.has(node.type);

/** The nodes in `node`, in the sequence of the code. ESLint adds a parent to each node, which is not here. */
export function childrenOf(node: Node): Node[] {
  const fields = node as unknown as Record<string, Node | (Node | null)[] | null | undefined>;
  return (visitorKeys[node.type] ?? [])
    .flatMap((key) => fields[key])
    .filter((child) => child !== null && child !== undefined);
}

export function unwrap(node: Node): Node {
  let inner = node;
  while (WRAPPERS.has(inner.type)) inner = (inner as Node & { expression: Node }).expression;
  return inner;
}

/** The statements with their own names. A function has its parameters here, and its body is a block. */
const BLOCKS = new Set([
  'BlockStatement',
  'CatchClause',
  'ForInStatement',
  'ForOfStatement',
  'ForStatement',
  'StaticBlock',
  'SwitchStatement',
]);

export const isBlock = (node: Node): boolean => BLOCKS.has(node.type);

/** The names in a pattern, such as a parameter. */
function namesIn(pattern: Node): string[] {
  if (pattern.type === 'Identifier') return [pattern.name];
  if (pattern.type === 'TSTypeAnnotation') return [];
  // The key of a property and a default value make no name.
  if (pattern.type === 'Property') return namesIn(pattern.value);
  if (pattern.type === 'AssignmentPattern') return namesIn(pattern.left);
  return childrenOf(pattern).flatMap(namesIn);
}

/** The names that `node` makes, but not those in its functions and blocks. */
export function readNames(node: Node, outer?: Names): Names {
  const names: Names = { own: new Map(), outer };
  const add = (name: string, value?: Node | null) => {
    const fn = value && unwrap(value);
    names.own.set(name, fn && isFunction(fn) ? { node: fn, names } : undefined);
  };
  const read = (child: Node) => {
    if (child.type === 'FunctionDeclaration' && child.id) add(child.id.name, child);
    if (isFunction(child) || isBlock(child)) return;
    if (child.type === 'VariableDeclarator') {
      for (const name of namesIn(child.id)) add(name, child.init);
    }
    childrenOf(child).forEach(read);
  };
  if (isFunction(node)) {
    for (const name of (node.params as Node[]).flatMap(namesIn)) add(name);
  }
  if (node.type === 'CatchClause' && node.param) {
    for (const name of namesIn(node.param)) add(name);
  }
  childrenOf(node).forEach(read);
  return names;
}

/** Look for `name` from the inner function to the file. */
export function findName(
  names: Names,
  name: string,
): { isLocal: boolean; fn: LocalFunction | undefined } {
  for (let current: Names | undefined = names; current; current = current.outer) {
    if (current.own.has(name)) return { isLocal: true, fn: current.own.get(name) };
  }
  return { isLocal: false, fn: undefined };
}
