import swarupa from 'swarupa-lint';

// The typecheck reads the types of the plugin only if a file uses them.
export const ruleNames: string[] = Object.keys(swarupa.rules);
