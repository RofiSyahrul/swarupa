import assert from 'node:assert/strict';
import { test } from 'node:test';
import { thankOnce } from './rules.ts';

const pull = '[#127](https://github.com/RofiSyahrul/swarupa/pull/127)';
const commit = '[`355ab1f`](https://github.com/RofiSyahrul/swarupa/commit/355ab1f)';
const ada = '[@ada](https://github.com/ada)';
const grace = '[@grace](https://github.com/grace)';

test('an author with two changes gets one line at the end of the version', () => {
  const changelog = `# swarupa

## 0.1.0

### Minor Changes

- ${pull} ${commit} Thanks ${ada}! - Fix the order of the rows.

### Patch Changes

- ${pull} ${commit} Thanks ${ada}! - Fix a second thing.
  
  With a second paragraph.
`;
  assert.equal(
    thankOnce(changelog),
    `# swarupa

## 0.1.0

### Minor Changes

- ${pull} ${commit} - Fix the order of the rows.

### Patch Changes

- ${pull} ${commit} - Fix a second thing.
  
  With a second paragraph.

Thanks to ${ada}!
`,
  );
});

test('each version thanks its own authors, and an older version stays the same', () => {
  const older = `## 0.1.0

### Minor Changes

- ${pull} ${commit} - The first release.

Thanks to ${ada}!
`;
  const newer = (lines: string) => `# swarupa

## 0.2.0

### Minor Changes

${lines}
`;
  assert.equal(
    thankOnce(
      `${newer(`- ${pull} Thanks ${grace}, ${ada}! - One.\n- ${pull} Thanks ${grace}! - Two.`)}\n${older}`,
    ),
    `${newer(`- ${pull} - One.\n- ${pull} - Two.\n\nThanks to ${grace}, ${ada}!`)}\n${older}`,
  );
});

test('a line without links keeps only its text', () => {
  assert.equal(
    thankOnce(`## 0.1.0\n\n- Thanks ${ada}! - Fix the order.\n`),
    `## 0.1.0\n\n- Fix the order.\n\nThanks to ${ada}!\n`,
  );
});

test('a version without authors, and the word "Thanks" in a text, stay the same', () => {
  const changelog = '## 0.1.0\n\n- Show "Thanks [@you](/you)! - Bye" after a form.\n';
  assert.equal(thankOnce(changelog), changelog);
});
