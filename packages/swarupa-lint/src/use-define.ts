import type { Class, Expression } from 'oxc-parser';
import type { Rule } from './types.ts';

const HTML_ELEMENT = /^HTML[A-Za-z]*Element$/;
const MESSAGE =
  'Make a component with define() from swarupa, not with a class. It cleans up when the component goes away.';

function isCustomElements(node: Expression): boolean {
  if (node.type === 'Identifier') return node.name === 'customElements';
  return (
    node.type === 'MemberExpression' &&
    node.property.type === 'Identifier' &&
    node.property.name === 'customElements'
  );
}

/** `biome/use-define.grit` is the same rule for Biome. */
export const useDefine: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Make each component with define(), not with a class.' },
    schema: [],
  },
  create(context) {
    const checkClass = ({ superClass }: Class) => {
      if (superClass?.type !== 'Identifier' || !HTML_ELEMENT.test(superClass.name)) return;
      context.report({ node: superClass, message: MESSAGE });
    };
    return {
      ClassDeclaration: checkClass,
      ClassExpression: checkClass,
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') return;
        if (callee.property.name !== 'define' || !isCustomElements(callee.object)) return;
        context.report({ node, message: MESSAGE });
      },
    };
  },
};
