/** Test setup: importing this file gives Node the browser globals of happy-dom, and `reportError()`. */
import { createRequire } from 'node:module';

// A test runner can have its own document. The project then does not need happy-dom. With `await
// import()` here, the next import of a test file could load before the document exists.
if (typeof document === 'undefined') {
  const require = createRequire(import.meta.url);
  const happyDom: typeof import('@happy-dom/global-registrator') = require('@happy-dom/global-registrator');
  happyDom.GlobalRegistrator.register();
}

globalThis.reportError ??= (error) => {
  const event = new ErrorEvent('error', { cancelable: true, error, message: String(error) });
  window.dispatchEvent(event);
  if (event.defaultPrevented) return;
  // Not in the current code, because an error in one component must not stop the others.
  process.nextTick(() => {
    throw error;
  });
};
