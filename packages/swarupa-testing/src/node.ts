/** Test setup: importing this file gives Node the browser globals of happy-dom, and `reportError()`. */
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// A test runner can have its own document.
if (typeof document === 'undefined') GlobalRegistrator.register();

globalThis.reportError ??= (error) => {
  const event = new ErrorEvent('error', { cancelable: true, error, message: String(error) });
  window.dispatchEvent(event);
  if (event.defaultPrevented) return;
  // Not in the current code, because an error in one component must not stop the others.
  process.nextTick(() => {
    throw error;
  });
};
