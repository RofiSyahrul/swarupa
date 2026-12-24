/** The parts of the rule format of ESLint that this package uses. Oxlint has the same format. */
import type { Node, VisitorObject } from 'oxc-parser';

interface RuleContext {
  /** The absolute path of the file. */
  filename: string;
  cwd: string;
  options: readonly unknown[];
  report(problem: { node: Node; message: string }): void;
}

/** A mapped type, because ESLint accepts only a visitor that can have other keys. */
type RuleVisitor = { [Name in keyof VisitorObject]: VisitorObject[Name] };

export interface Rule {
  meta: { type: 'problem'; docs: { description: string }; schema: object[] };
  create(context: RuleContext): RuleVisitor;
}
