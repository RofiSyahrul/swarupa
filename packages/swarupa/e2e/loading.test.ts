import { readFile } from 'node:fs/promises';
import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, library, test } from './library.ts';

/** The scripts that can run before the browser read all the HTML. */
const SCRIPTS = {
  'an async module': '<script type="module" async src="/component.js"></script>',
  'import() in a classic script': '<script>import("/component.js");</script>',
};

const COMPONENT = `
import { define, on, bindText, signal } from '/swarupa.min.js';
globalThis.started = [];
define('slow-counter', ({ host, get }) => {
  started.push(host.id);
  const count = signal(0);
  bindText(get('output'), () => count.value);
  on(get('button'), 'click', () => {
    count.value++;
  });
});
// This runs after the microtask that can start a component.
setTimeout(() => {
  globalThis.afterDefine = [document.readyState, document.querySelector('#first')?.innerHTML];
  fetch('/send-second-part', { method: 'POST' });
});`;

const firstPart = (script: string) => `<!doctype html>
<html lang="en">
<title>Test</title>
${script}
<!-- A browser can wait for more text before it reads the first part. ${'-'.repeat(4096)} -->
<slow-counter id="first">`;

const SECOND_PART = `<button>Add to first</button><output aria-label="First"></output></slow-counter>
<slow-counter id="second">
  <button>Add to second</button><output aria-label="Second"></output>
</slow-counter>`;

declare global {
  var started: string[];
  /** The state of the page, and the content of the first component. */
  var afterDefine: [DocumentReadyState, string | undefined];
}

/** Sends the second part of the page only when the page asks for it. */
async function startServer(script: string) {
  const files: Record<string, string> = {
    '/component.js': COMPONENT,
    '/swarupa.min.js': await readFile(library, 'utf8'),
  };
  let page: ServerResponse | undefined;
  const server = createServer(({ url = '' }, response) => {
    if (url === '/') {
      page = response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      page.write(firstPart(script));
      return;
    }
    if (url === '/send-second-part') page?.end(SECOND_PART);
    const file = files[url];
    response.writeHead(file ? 200 : 204, { 'content-type': 'text/javascript' }).end(file);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

for (const [name, script] of Object.entries(SCRIPTS)) {
  test(`${name} can define a component before the server sends its content`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit' && name === 'an async module',
      'WebKit runs a module script only after it read all the HTML.',
    );
    const server = await startServer(script);
    try {
      await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
      expect(await page.evaluate(() => afterDefine)).toEqual(['loading', '']);
      expect(await page.evaluate(() => started)).toEqual(['first', 'second']);
      for (const id of ['first', 'second']) {
        const output = page.getByRole('status', { name: id });
        await expect(output).toHaveText('0');
        await page.getByRole('button', { name: `Add to ${id}` }).click();
        await expect(output).toHaveText('1');
      }
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
}
