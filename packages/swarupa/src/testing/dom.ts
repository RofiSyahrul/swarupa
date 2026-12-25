/** Test setup: importing this file gives Node the browser globals of happy-dom. */
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { type UserEvent, userEvent } from '@testing-library/user-event';

GlobalRegistrator.register();

/** Put `html` in an empty page and return the first element. */
export function page(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
}

/**
 * A simulated user for one test. The helper passes the document to user-event.
 * Without it, user-event uses the global document from import time, before happy-dom makes it.
 */
export const setupUser = (): UserEvent => userEvent.setup({ document });

/** `reportError()` throws, as in Node without a `reportError()`. */
export function throwReportedErrors(): void {
  globalThis.reportError = (error) => {
    throw error;
  };
}
