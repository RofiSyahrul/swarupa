import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { testInLinters } from './testing/cases.ts';
import { createProject, removeProject } from './testing/project.ts';

/** The functions of `swarupa` that add a cleanup. */
const NEED_SCOPE = [
  'bindAttr',
  'bindClass',
  'bindGroup',
  'bindInput',
  'bindStyle',
  'bindText',
  'computed',
  'delegate',
  'each',
  'effect',
  'getAbortSignal',
  'on',
  'onCleanup',
  'onVisible',
  'readAttr',
  'readFromParent',
  'readOnEvent',
  'readVisible',
  'savedSignal',
  'shareWithChildren',
];
const NEED_NO_SCOPE = ['define', 'exposeProp', 'flush', 'getJson', 'signal', 'untracked'];

/** The end of an incorrect line has the reason and the function: `// await: effect`. */
const MARK = /\/\/ (await|handler|callback): (\w+)$/;
const RETURN_NO_STOP = new Set(['onCleanup', 'each', 'getAbortSignal', 'computed', 'savedSignal']);
const messages: Record<string, (name: string) => string> = {
  await: (name) =>
    `Call ${name}() before the first await. After it there is no scope, so nothing cleans up when the component goes away.`,
  handler: (name) =>
    `An event handler has no scope, so nothing cleans up ${name}() when the component goes away. Call it in the setup${RETURN_NO_STOP.has(name) ? '.' : ', or keep the function that it returns and call it.'}`,
  callback: (name) =>
    `This callback has no scope, so nothing cleans up ${name}() when the component goes away. Call it in the setup.`,
};

const IMPORTS = `import { define, delegate, each, effect, on, onCleanup, signal, untracked } from 'swarupa';`;
/** Put the code in a setup. */
const setup = (code: string) => `${IMPORTS}
define('my-card', ({ host, get }) => {
${code}
});`;

const cases: Record<string, string> = {
  'reports each function that adds a cleanup': `import { ${NEED_SCOPE.join(', ')}, define } from 'swarupa';
define('my-card', async () => {
  await load();
${NEED_SCOPE.map((name) => `  ${name}(); // await: ${name}`).join('\n')}
});`,
  'accepts the other functions of swarupa': `import { ${NEED_NO_SCOPE.join(', ')} } from 'swarupa';
define('my-card', async () => {
  await load();
${NEED_NO_SCOPE.map((name) => `  ${name}();`).join('\n')}
});`,
  'accepts a call before the first await, and in the argument of the await': setup(`
  async function load() {
    effect(run);
    await on(host, 'click', run);
  }`),
  'reports a call that has an await in its arguments': setup(`
  const load = async () => {
    on(await target(), 'click', run); // await: on
  };`),
  'reports a nested async function, and not the code around it': setup(`
  const load = async () => {
    const text = await request();
    if (text) {
      onCleanup(run); // await: onCleanup
    }
  };
  load();
  effect(run);`),
  'accepts calls at the top of a file, and in a helper outside a setup': `${IMPORTS}
await ready();
effect(run);
test('a card', async () => {
  await ready();
  effect(run);
  on(document, 'click', () => effect(run));
});`,
  'reports a setup that has a name, and the setup of a row': `${IMPORTS}
define('my-card', show);
async function show({ get }) {
  await ready();
  effect(run); // await: effect
  each(get('ul'), items, key, setupRow); // await: each
}
const setupRow = async ({ host }) => {
  await ready();
  on(host, 'click', run); // await: on
};`,
  'follows another name of an import, and ignores other code with the same name': `import { define, effect as follow } from 'swarupa';
import { effect } from 'other-library';
define('my-card', async ({ on }) => {
  await ready();
  follow(run); // await: effect
  effect(run);
  on(run);
});
define('my-list', async (follow) => {
  await ready();
  follow(run);
});`,
  'accepts a call when each path with an await ends before it': setup(`
  async function load() {
    if (cached) {
      await refresh();
      return;
    }
    if (broken) throw await reason();
    effect(run);
  }`),
  'reports a call when one of the paths before it has an await': setup(`
  async function load() {
    if (cached) await refresh();
    else effect(run);
    effect(run); // await: effect
  }
  async function choose() {
    const text = cached ? effect(run) : await request();
    effect(run); // await: effect
  }`),
  'reports the second round of a loop': setup(`
  async function load() {
    for (const url of urls) {
      on(host, url, run); // await: on
      await request(url);
    }
  }
  async function wait() {
    do {
      effect(run); // await: effect
    } while (await next());
  }
  async function count() {
    for (let i = 0; i < 3; i += await step()) effect(run); // await: effect
  }`),
  'follows break and continue': setup(`
  async function first() {
    while (true) {
      if (await request()) break;
    }
    effect(run); // await: effect
  }
  async function second() {
    for (const url of urls) {
      effect(run);
      if (url) {
        await request(url);
        return;
      }
    }
    effect(run);
  }
  async function third() {
    all: for (const url of urls) {
      effect(run); // await: effect
      for (const part of url) {
        await request(part);
        continue all;
      }
    }
  }`),
  'reports the body of for await, and the code after it': setup(`
  async function load() {
    for await (const part of parts) effect(run); // await: effect
    effect(run); // await: effect
  }`),
  'follows try, catch and finally': setup(`
  async function load() {
    try {
      effect(run);
      await request();
    } catch {
      effect(run); // await: effect
    } finally {
      onCleanup(run); // await: onCleanup
    }
  }
  async function send() {
    try {
      return await request();
    } finally {
      effect(run); // await: effect
    }
  }
  async function read() {
    try {
      for await (const part of parts) show(part);
    } catch {
      effect(run); // await: effect
    }
  }
  async function leave() {
    while (true) {
      try {
        if (ready) break;
        return;
      } finally {
        await close();
      }
    }
    effect(run); // await: effect
  }
  async function correct() {
    try {
      effect(run);
    } catch {
      await report();
      return;
    }
    effect(run);
  }`),
  'follows the cases of a switch': setup(`
  async function load() {
    switch (kind) {
      case 'a':
        await request();
      case 'b':
        effect(run); // await: effect
        break;
      default:
        effect(run);
        return;
    }
    effect(run); // await: effect
  }
  async function choose() {
    kinds: switch (kind) {
      default:
        await request();
        break;
    }
    effect(run); // await: effect
  }`),
  'an unknown callback has the state of the code around it': setup(`
  items.forEach((item) => on(item, 'click', run));
  const load = async () => {
    items.forEach((item) => on(item, 'click', run));
    await request();
    items.forEach((item) => {
      on(item, 'click', run); // await: on
    });
    untracked(() => effect(run)); // await: effect
    (() => effect(run))(); // await: effect
    items.forEach(follow);
  };
  function follow(item) {
    effect(run); // await: effect
  }`),
  'a callback of swarupa has a scope, but not after its own await': setup(`
  const load = async () => {
    await request();
    effect(() => { // await: effect
      onCleanup(run);
    });
  };
  effect(async () => {
    onCleanup(run);
    await request();
    onCleanup(run); // await: onCleanup
  });`),
  'reports an event handler': setup(`
  on(host, 'click', () => {
    effect(run); // handler: effect
    onCleanup(run); // handler: onCleanup
  });
  on(host, 'click', () => effect(run)); // handler: effect
  delegate(host, 'click', 'a', () => effect(run)); // handler: effect
  host.addEventListener('click', function () {
    ready && effect(run); // handler: effect
  });
  on(host, 'click', open);
  function open() {
    effect(run); // handler: effect
  }
  on(host, 'click', openAll);`).concat(`
function openAll() {
  items.forEach((item) => effect(run)); // handler: effect
}`),
  'accepts a call in an event handler that the code can stop': setup(`
  on(host, 'pointerdown', () => {
    const stop = on(document, 'pointermove', run);
    on(document, 'pointerup', () => stop(), { once: true });
    const stops = items.map((item) => on(item, 'click', run));
  });`),
  'reports a call in an event handler that returns no function': setup(`
  on(host, 'click', () => {
    const list = each(get('ul'), items, key, run); // handler: each
    on(document, 'pointerup', run, { once: false }); // handler: on
  });`),
  'reports a call after an await in an event handler, also with a kept result': setup(`
  on(host, 'click', async () => {
    await save();
    const stop = effect(run); // callback: effect
  });
  let stop;
  const load = async () => {
    await request();
    stop = effect(run); // await: effect
  };`),
  'reports a later callback, also with a kept result': setup(`
  setTimeout(() => effect(run)); // callback: effect
  setInterval(() => effect(run), 9); // callback: effect
  requestIdleCallback(() => effect(run)); // callback: effect
  queueMicrotask(() => effect(run)); // callback: effect
  request().finally(() => effect(run)); // callback: effect
  window.requestAnimationFrame(() => {
    const stop = effect(run); // callback: effect
  });
  request().then((text) => {
    effect(run); // callback: effect
  }).catch(fail);
  function fail() {
    onCleanup(run); // callback: onCleanup
  }`),
  'ignores a function with the same name in a different function': setup(`
  const open = () => {
    effect(run);
  };
  open();`).concat(`
define('my-list', ({ host }) => {
  const open = () => {
    effect(run); // handler: effect
  };
  on(host, 'click', open);
  const setTimeout = (fn) => fn();
  setTimeout(() => effect(run));
});`),
  'reports a listener with once for a list of events': setup(`
  on(host, 'pointerdown', () => {
    on(document, ['pointerup', 'pointercancel'], run, { once: true }); // handler: on
  });`),
  'reports a call in an event handler when the code loses the returned function': setup(`
  on(host, 'click', () => {
    untracked(() => effect(run)); // handler: effect
    (() => effect(run))(); // handler: effect
    ready, effect(run); // handler: effect
    items.forEach((item) => {
      return on(item, 'click', run); // handler: on
    });
    return effect(run); // handler: effect
  });
  on(host, 'click', () => {
    const start = () => effect(run);
    const stops = items.map((item) => {
      return on(item, 'click', run);
    });
  });`),
  'reads a callback in a condition': setup(`
  on(host, 'click', ready ? () => {
    effect(run); // handler: effect
  } : open);
  setTimeout(ready && (() => effect(run))); // callback: effect
  function open() {
    onCleanup(run); // handler: onCleanup
  }`),
  'each block has its own names': setup(`
  if (ready) {
    const open = () => {
      effect(run); // handler: effect
    };
    on(host, 'click', open);
  } else {
    const open = () => {
      onCleanup(run); // handler: onCleanup
    };
    on(host, 'click', open);
  }
  async function load() {
    for (const effect of effects) effect();
    try {
      await request();
    } catch (onCleanup) {
      onCleanup();
    }
    effect(run); // await: effect
    onCleanup(run); // await: onCleanup
  }`),
  'reads a function after a return': setup(`
  return;
  async function load() {
    await request();
    effect(run); // await: effect
  }`),
};

const folders = Object.entries(cases).map(([name, code], index) => ({
  folder: `case-${index}`,
  name,
  code,
  errors: code.split('\n').flatMap((text, line) => {
    const [, reason = '', fn = ''] = MARK.exec(text) ?? [];
    return reason ? [`${line + 1}: ${messages[reason]?.(fn)}`] : [];
  }),
}));

const root = createProject({
  ...Object.fromEntries(folders.map(({ folder, code }) => [`${folder}/card.js`, code])),
  'package.json': JSON.stringify({
    type: 'module',
    'swarupa-lint': { 'needs-scope': '**/*.js' },
  }),
});
after(() => removeProject(root));

testInLinters('needs-scope', root, { 'swarupa/needs-scope': 'error' }, folders);

test('the cases know each function that swarupa exports', async () => {
  const swarupa = await import(import.meta.resolve('swarupa'));
  assert.deepEqual(Object.keys(swarupa).sort(), [...NEED_SCOPE, ...NEED_NO_SCOPE].sort());
});
