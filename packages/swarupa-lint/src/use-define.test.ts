import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  createProject,
  type Found,
  removeProject,
  runBiome,
  runEslint,
  runOxlint,
} from './testing/project.ts';

const MESSAGE =
  'Make a component with define() from swarupa, not with a class. It cleans up when the component goes away.';

/** The code by file name. The lines that contain `// error` are wrong. */
const cases: Record<string, string> = {
  'define.js': "import { define } from 'swarupa';\ndefine('my-card', () => {});",
  'class.js': 'class Card extends HTMLElement {} // error',
  'class-expression.js': 'const Card = class extends HTMLElement {}; // error',
  'other-element.js': 'class Card extends HTMLButtonElement {} // error',
  'custom-elements.js': "customElements.define('my-card', Card); // error",
  'window.js': "\nwindow.customElements.define('my-card', Card); // error",
  'other-class.js': 'class Card extends Base {}\nclass Plain {}',
  'other-define.js': "registry.define('my-card', Card);\ncustomElements.get('my-card');",
};

const root = createProject(cases);
after(() => removeProject(root));

const rules = { 'swarupa/use-define': 'error' };
const linters: Record<string, () => Found[] | Promise<Found[]>> = {
  ESLint: () => runEslint(root, rules),
  Oxlint: () => runOxlint(root, rules),
  Biome: () => runBiome(root),
};

const inOrder = (found: Found[]) => found.sort((a, b) => a.file.localeCompare(b.file));

const expected = Object.entries(cases).flatMap(([file, code]) =>
  code
    .split('\n')
    .flatMap((text, index) =>
      text.endsWith('// error') ? [{ file, line: index + 1, message: MESSAGE }] : [],
    ),
);

for (const [name, lint] of Object.entries(linters)) {
  test(`use-define in ${name} reports a component that is a class, and no other class`, async () => {
    assert.deepEqual(inOrder(await lint()), inOrder([...expected]));
  });
}
