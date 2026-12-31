/** The plugin for ESLint and Oxlint. Biome reads `biome-manifest.json`. */
import { needsScope } from './needs-scope.ts';
import { selectors } from './selectors.ts';
import type { Rule } from './types.ts';
import { useDefine } from './use-define.ts';

const rules: Record<string, Rule> = {
  'needs-scope': needsScope,
  selectors,
  'use-define': useDefine,
};

export default { meta: { name: 'swarupa' }, rules };
