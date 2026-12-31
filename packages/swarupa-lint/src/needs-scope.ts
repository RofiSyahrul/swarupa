import type { CallExpression, Node, Program } from 'oxc-parser';
import { importsOf, SETUPS } from './imports.ts';
import {
  childrenOf,
  type FunctionNode,
  findName,
  isBlock,
  isFunction,
  type LocalFunction,
  type Names,
  readNames,
  unwrap,
} from './local-names.ts';
import type { Rule } from './types.ts';

/** The functions that add a cleanup and return a function that stops the work. */
const STOPPABLE = new Set([
  'bindAttr',
  'bindClass',
  'bindGroup',
  'bindInput',
  'bindStyle',
  'bindText',
  'delegate',
  'effect',
  'on',
  'onVisible',
]);
/** All functions that add a cleanup. */
const NEED_SCOPE = new Set([
  ...STOPPABLE,
  'computed',
  'each',
  'getAbortSignal',
  'onCleanup',
  'readAttr',
  'readFromParent',
  'readOnEvent',
  'readVisible',
  'savedSignal',
  'shareWithChildren',
]);
const LISTENERS = new Set(['on', 'delegate']);
/** The functions of the browser that call a function later. */
const LATER = new Set([
  'setTimeout',
  'setInterval',
  'requestAnimationFrame',
  'requestIdleCallback',
  'queueMicrotask',
]);
const PROMISE_METHODS = new Set(['then', 'catch', 'finally']);

/**
 * What the code at one point has:
 * - `scope`: a scope.
 * - `handler`: no scope, but the component is on the page.
 * - `await` and `callback`: no scope, and the component can be away.
 * - `ended`: the code does not run, for example after a `return`.
 */
type State = 'scope' | 'handler' | 'await' | 'callback' | 'ended';
/** When two paths meet, the last one of this list wins. */
const STATES: State[] = ['ended', 'scope', 'handler', 'await', 'callback'];

const MESSAGES: Partial<Record<State, (name: string) => string>> = {
  await: (name) =>
    `Call ${name}() before the first await. After it there is no scope, so nothing cleans up when the component goes away.`,
  handler: (name) =>
    `An event handler has no scope, so nothing cleans up ${name}() when the component goes away. Call it in the setup${STOPPABLE.has(name) ? ', or keep the function that it returns and call it' : ''}.`,
  callback: (name) =>
    `This callback has no scope, so nothing cleans up ${name}() when the component goes away. Call it in the setup.`,
};

const join = (...states: State[]): State =>
  states.reduce((a, b) => (STATES.indexOf(a) > STATES.indexOf(b) ? a : b));

function afterAwait(state: State): State {
  if (state === 'ended') return state;
  // In an event handler, a call before the await would have no scope too.
  return state === 'scope' || state === 'await' ? 'await' : 'callback';
}

/** A statement that `break` or `continue` can end, with the states at these places. */
interface Target {
  label: string | undefined;
  kind: 'loop' | 'switch' | 'label';
  breaks: State;
  continues: State;
}

/** The parts of a loop that run in each round. */
interface Round {
  test?: Node | null;
  body: Node;
  update?: Node | null;
  /** The test comes after the body. */
  isTestLast?: boolean;
  /** Each round starts with an await. */
  isAwait?: boolean;
}

const isTrue = (node: Node) => node.type === 'Literal' && node.value === true;

/**
 * The call has `{ once: true }`, so the browser removes the listener after the first event. For a list
 * of events, it removes only the listener of that event.
 */
const isOnce = (call: CallExpression) =>
  call.arguments[1]?.type !== 'ArrayExpression' &&
  call.arguments.some(
    (argument) =>
      argument.type === 'ObjectExpression' &&
      argument.properties.some(
        (property) =>
          property.type === 'Property' &&
          property.key.type === 'Identifier' &&
          property.key.name === 'once' &&
          isTrue(property.value),
      ),
  );

/** How a function starts. */
interface Start {
  state: State;
  /** The function is in a setup. */
  isInSetup: boolean;
}

/** Follows the paths of a script, and finds the calls that need a scope and have none. */
class ScopeCheck {
  readonly #imports: Map<string, string>;
  readonly #report: (node: Node, message: string) => void;
  /** The functions that wait for the check. */
  readonly #waiting: (LocalFunction & Start)[] = [];
  /** The starts of each function that the check knows already. */
  readonly #known = new Map<FunctionNode, Set<string>>();
  readonly #reported = new Set<Node>();
  /** The calls whose result the code does not keep, and the functions whose caller does not keep it. */
  readonly #unused = new Set<Node>();

  // These fields are for the function that the check reads now.
  #names: Names = { own: new Map(), outer: undefined };
  #isInSetup = false;
  #isResultUnused = false;
  #targets: Target[] = [];
  #label: string | undefined = undefined;
  /** The states from which the code can throw an error, all together. */
  #thrown: State = 'ended';

  constructor(imports: Map<string, string>, report: (node: Node, message: string) => void) {
    this.#imports = imports;
    this.#report = report;
  }

  checkFile(program: Program) {
    this.#names = readNames(program);
    this.#visit(program, 'scope');
    for (let next = this.#waiting.pop(); next; next = this.#waiting.pop())
      this.#checkFunction(next);
  }

  #checkFunction({ node, names, state, isInSetup }: LocalFunction & Start) {
    this.#names = readNames(node, names);
    this.#isInSetup = isInSetup;
    this.#isResultUnused = this.#unused.has(node);
    this.#targets = [];
    this.#visitAll(childrenOf(node), state);
  }

  /** The functions of this file that `value` can be. */
  #functionsOf(value: Node): LocalFunction[] {
    const node = unwrap(value);
    if (isFunction(node)) return [{ node, names: this.#names }];
    if (node.type === 'LogicalExpression') {
      return [node.left, node.right].flatMap((side) => this.#functionsOf(side));
    }
    if (node.type === 'ConditionalExpression') {
      return [node.consequent, node.alternate].flatMap((side) => this.#functionsOf(side));
    }
    const fn = node.type === 'Identifier' && findName(this.#names, node.name).fn;
    return fn ? [fn] : [];
  }

  /** Check the functions in `value` later. */
  #start(value: Node, start: Start) {
    for (const fn of this.#functionsOf(value)) {
      const known = this.#known.get(fn.node) ?? new Set();
      this.#known.set(fn.node, known);
      const key = `${start.state} ${start.isInSetup}`;
      if (known.has(key)) continue;
      known.add(key);
      this.#waiting.push({ ...fn, ...start });
    }
  }

  /** Nothing keeps the value of `value`. */
  #noteUnused(value: Node) {
    const node = unwrap(value);
    if (node.type === 'CallExpression') this.#unused.add(node);
    if (node.type === 'LogicalExpression') this.#noteUnused(node.right);
    if (node.type === 'SequenceExpression') {
      for (const item of node.expressions) this.#noteUnused(item);
    }
    if (node.type === 'UnaryExpression') this.#noteUnused(node.argument);
    if (node.type === 'ConditionalExpression') {
      this.#noteUnused(node.consequent);
      this.#noteUnused(node.alternate);
    }
  }

  /** The caller of the functions in `value` does not keep their result. */
  #noteUnusedResult(value: Node) {
    for (const { node } of this.#functionsOf(value)) {
      this.#unused.add(node);
      // An arrow function without braces has no return.
      if (node.type === 'ArrowFunctionExpression' && node.expression) this.#noteUnused(node.body);
    }
  }

  /** Go through `nodes` in their sequence. Returns the state after them. */
  #visitAll(nodes: (Node | null | undefined)[], state: State): State {
    return nodes.reduce<State>(
      (current, node) => (node ? this.#visit(node, current) : current),
      state,
    );
  }

  /** Go through `node`. Returns the state after it. */
  #visit(node: Node, state: State): State {
    if (isFunction(node)) {
      // Other code can call it at a time that the check does not know.
      this.#start(node, { state: 'scope', isInSetup: this.#isInSetup });
      return state;
    }
    const label = this.#label;
    this.#label = undefined;
    const outer = this.#names;
    if (isBlock(node)) this.#names = readNames(node, outer);
    const visitNode = this.#visitors[node.type];
    const after = visitNode
      ? visitNode(node as never, state, label)
      : this.#visitAll(childrenOf(node), state);
    this.#names = outer;
    return after;
  }

  readonly #visitors: {
    [Type in Node['type']]?: (
      node: Extract<Node, { type: Type }>,
      state: State,
      label: string | undefined,
    ) => State;
  } = {
    CallExpression: (node, state) => this.#visitCall(node, state),
    NewExpression: (node, state) => {
      const after = this.#visitArguments(node.arguments, this.#visit(node.callee, state));
      for (const argument of node.arguments) this.#startCallback(argument, after);
      return after;
    },
    AwaitExpression: (node, state) => {
      const after = afterAwait(this.#visit(node.argument, state));
      this.#thrown = join(this.#thrown, after);
      return after;
    },
    ExpressionStatement: (node, state) => {
      this.#noteUnused(node.expression);
      return this.#visit(node.expression, state);
    },
    ConditionalExpression: (node, state) => this.#visitBranches(node, state),
    IfStatement: (node, state) => this.#visitBranches(node, state),
    ReturnStatement: (node, state) => {
      if (node.argument && this.#isResultUnused) this.#noteUnused(node.argument);
      this.#visitAll([node.argument], state);
      return 'ended';
    },
    ThrowStatement: (node, state) => {
      this.#visit(node.argument, state);
      return 'ended';
    },
    BreakStatement: (node, state) => {
      const target = this.#findTarget(node.label?.name, false);
      if (target) target.breaks = join(target.breaks, state);
      return 'ended';
    },
    ContinueStatement: (node, state) => {
      const target = this.#findTarget(node.label?.name, true);
      if (target) target.continues = join(target.continues, state);
      return 'ended';
    },
    LabeledStatement: (node, state) => {
      const target = this.#addTarget(node.label.name, 'label');
      this.#label = node.label.name;
      const after = this.#visit(node.body, state);
      this.#targets.pop();
      return join(after, target.breaks);
    },
    ForStatement: (node, state, label) =>
      this.#visitLoop(node, this.#visitAll([node.init], state), label),
    ForInStatement: ({ left, right, body }, state, label) =>
      this.#visitLoop({ test: left, body }, this.#visit(right, state), label),
    ForOfStatement: ({ left, right, body, await: isAwait }, state, label) =>
      this.#visitLoop({ test: left, body, isAwait }, this.#visit(right, state), label),
    WhileStatement: (node, state, label) => this.#visitLoop(node, state, label),
    DoWhileStatement: (node, state, label) =>
      this.#visitLoop({ ...node, isTestLast: true }, state, label),
    SwitchStatement: (node, state, label) => {
      const target = this.#addTarget(label, 'switch');
      let test = this.#visit(node.discriminant, state);
      let after: State = 'ended';
      for (const item of node.cases) {
        test = this.#visitAll([item.test], test);
        after = this.#visitAll(item.consequent, join(after, test));
      }
      this.#targets.pop();
      const hasDefault = node.cases.some((item) => item.test === null);
      return join(after, target.breaks, hasDefault ? 'ended' : test);
    },
    TryStatement: ({ block, handler, finalizer }, state) => {
      const outer = this.#thrown;
      const targets = this.#targets;
      // A break in this statement runs finally before it leaves.
      if (finalizer) {
        this.#targets = targets.map((target) => ({
          ...target,
          breaks: 'ended',
          continues: 'ended',
        }));
      }
      this.#thrown = state;
      const afterBlock = this.#visit(block, state);
      const afterHandler = handler ? this.#visit(handler, this.#thrown) : 'ended';
      // finally also runs after an error, and after a return.
      const all = this.#thrown;
      this.#thrown = join(outer, all);
      const after = join(afterBlock, afterHandler);
      if (!finalizer) return after;
      const jumps = this.#targets;
      this.#targets = targets;
      for (const [index, target] of targets.entries()) {
        const { breaks = 'ended', continues = 'ended' } = jumps[index] ?? {};
        target.breaks = join(target.breaks, this.#visit(finalizer, breaks));
        target.continues = join(target.continues, this.#visit(finalizer, continues));
      }
      this.#visit(finalizer, all);
      return this.#visit(finalizer, after);
    },
  };

  #visitBranches(
    {
      test,
      consequent,
      alternate,
    }: { test: Node; consequent: Node; alternate?: Node | null | undefined },
    state: State,
  ): State {
    const start = this.#visit(test, state);
    return join(this.#visit(consequent, start), this.#visitAll([alternate], start));
  }

  #addTarget(label: string | undefined, kind: Target['kind']): Target {
    const target: Target = { label, kind, breaks: 'ended', continues: 'ended' };
    this.#targets.push(target);
    return target;
  }

  #findTarget(label: string | undefined, isContinue: boolean): Target | undefined {
    return this.#targets.findLast((target) => {
      if (label !== undefined && target.label !== label) return false;
      if (isContinue) return target.kind === 'loop';
      return label !== undefined || target.kind !== 'label';
    });
  }

  /** Two rounds are sufficient, because the second one starts with each state of the first one. */
  #visitLoop({ test, body, update, isTestLast, isAwait }: Round, start: State, label?: string) {
    const target = this.#addTarget(label, 'loop');
    const isEndless = !test || isTrue(test);
    let state = start;
    let after: State = 'ended';
    const visitTest = (current: State) => {
      const next = isAwait ? afterAwait(current) : current;
      this.#thrown = join(this.#thrown, next);
      const tested = this.#visitAll([test], next);
      if (!isEndless) after = join(after, tested);
      return tested;
    };
    for (let round = 0; round < 2; round++) {
      const afterBody = this.#visit(body, isTestLast ? state : visitTest(state));
      const end = this.#visitAll([update], join(afterBody, target.continues));
      state = join(state, isTestLast ? visitTest(end) : end);
    }
    if (!isTestLast) visitTest(state);
    this.#targets.pop();
    return join(after, target.breaks);
  }

  /** The state after the arguments. The functions in them do not run yet. */
  #visitArguments(nodes: Node[], state: State): State {
    return this.#visitAll(
      nodes.filter((node) => !isFunction(unwrap(node))),
      state,
    );
  }

  #startCallback(argument: Node, state: State) {
    // Without this path, the code does not run at all.
    if (state !== 'ended') this.#start(argument, { state, isInSetup: this.#isInSetup });
  }

  #visitCall(node: CallExpression, state: State): State {
    const callee = unwrap(node.callee);
    const isInline = isFunction(callee);
    const after = this.#visitArguments(
      node.arguments,
      isInline ? state : this.#visit(node.callee, state),
    );
    if (isInline) {
      if (this.#unused.has(node)) this.#noteUnusedResult(callee);
      this.#startCallback(callee, after);
    }

    const { name = '', isMethod = false } = this.#nameOf(callee);
    const imported = isMethod ? undefined : this.#imports.get(name);
    if (imported) {
      this.#checkCall(node, imported, after);
      this.#startOfSwarupa(node, imported, after);
      return after;
    }
    const isHandler = name === 'addEventListener';
    const isLater = LATER.has(name) || (isMethod && PROMISE_METHODS.has(name));
    for (const argument of node.arguments) {
      if (isHandler || this.#unused.has(node)) this.#noteUnusedResult(argument);
      this.#startCallback(argument, isHandler ? 'handler' : isLater ? 'callback' : after);
    }
    return after;
  }

  /** The name of a function that this file does not make, or the name of a method. */
  #nameOf(callee: Node): { name?: string; isMethod?: boolean } {
    if (callee.type === 'Identifier') {
      return findName(this.#names, callee.name).isLocal ? {} : { name: callee.name };
    }
    if (callee.type !== 'MemberExpression' || callee.computed) return {};
    return callee.property.type === 'Identifier'
      ? { name: callee.property.name, isMethod: true }
      : {};
  }

  /** Start the functions that a function of `swarupa` gets. */
  #startOfSwarupa(node: CallExpression, imported: string, after: State) {
    for (const [index, argument] of node.arguments.entries()) {
      const isInSetup = this.#isInSetup || SETUPS.get(imported) === index;
      if (LISTENERS.has(imported)) {
        this.#noteUnusedResult(argument);
        this.#start(argument, { state: 'handler', isInSetup });
      } else if (imported === 'untracked') {
        if (this.#unused.has(node)) this.#noteUnusedResult(argument);
        this.#startCallback(argument, after);
      } else {
        this.#start(argument, { state: 'scope', isInSetup });
      }
    }
  }

  #checkCall(node: CallExpression, imported: string, state: State) {
    if (!this.#isInSetup || !NEED_SCOPE.has(imported) || this.#reported.has(node)) return;
    const message = MESSAGES[state];
    if (!message) return;
    const canStop = STOPPABLE.has(imported) && !this.#unused.has(node);
    if (state === 'handler' && (canStop || (imported === 'on' && isOnce(node)))) return;
    this.#reported.add(node);
    this.#report(node, message(imported));
  }
}

export const needsScope: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Call a function that adds a cleanup only where there is a scope.' },
    schema: [],
  },
  create: (context) => ({
    Program(node) {
      const imports = importsOf(node);
      if (imports.size === 0) return;
      new ScopeCheck(imports, (problem, message) =>
        context.report({ node: problem, message }),
      ).checkFile(node);
    },
  }),
};
