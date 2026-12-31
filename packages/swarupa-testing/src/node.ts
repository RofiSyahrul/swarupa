/**
 * Test setup: importing this file gives Node the browser globals of happy-dom, `reportError()`, and
 * the functions that a form field needs.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// A test runner can have its own document. The project then does not need happy-dom. With `await
// import()` here, the next import of a test file could load before the document exists.
if (typeof document === 'undefined') {
  const happyDom: typeof import('@happy-dom/global-registrator') = require('@happy-dom/global-registrator');
  happyDom.GlobalRegistrator.register();
}

// happy-dom does not have this function, which a form field needs. Only a project with form fields
// installs the package.
if (typeof HTMLElement !== 'undefined' && !('attachInternals' in HTMLElement.prototype)) {
  try {
    require('element-internals-polyfill');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
  }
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
