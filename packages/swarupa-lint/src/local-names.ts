/** The names of a script, and the functions that they mean. */
import {
  type ArrowFunctionExpression,
  type Function as NamedFunction,
  type Node,
  visitorKeys,
} from 'oxc-parser';

export type FunctionNode = NamedFunction | ArrowFunctionExpression;

/** The names that one function makes, or the file. */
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

/** The names in a pattern, such as a parameter. */
function namesIn(pattern: Node): string[] {
  if (pattern.type === 'Identifier') return [pattern.name];
  // The key of a property and a default value make no name.
  if (pattern.type === 'Property') return namesIn(pattern.value);
  if (pattern.type === 'AssignmentPattern') return namesIn(pattern.left);
  return childrenOf(pattern).flatMap(namesIn);
}

/** The names that the code in `node` makes, but not those in its functions. */
export function readNames(node: Node, outer?: Names): Names {
  const names: Names = { own: new Map(), outer };
  const add = (name: string, value?: Node | null) => {
    const known = names.own.has(name);
    const fn = value && unwrap(value);
    // Two blocks can use one name. The function is then not certain.
    names.own.set(name, fn && isFunction(fn) && !known ? { node: fn, names } : undefined);
  };
  const read = (child: Node) => {
    if (child.type === 'FunctionDeclaration' && child.id) add(child.id.name, child);
    if (isFunction(child)) return;
    if (child.type === 'VariableDeclarator') {
      for (const name of namesIn(child.id)) add(name, child.init);
    }
    if (child.type === 'CatchClause' && child.param) {
      for (const name of namesIn(child.param)) add(name);
    }
    childrenOf(child).forEach(read);
  };
  if (isFunction(node)) {
    for (const name of (node.params as Node[]).flatMap(namesIn)) add(name);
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
