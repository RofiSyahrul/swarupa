/*
 * Apply the saved theme before the first paint. The page thus does not flash in the other theme.
 * This is a classic script, because a module runs too late. It has no imports, and is not a component.
 */
(() => {
  const root = document.documentElement;
  try {
    const theme = localStorage.getItem('theme');
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch {
    // The browser can block the storage. The page then follows the system.
  }
  // A navigation replaces the attributes of <html>.
  document.addEventListener('astro:before-swap', (event) => {
    const { newDocument } = event as Event & { newDocument: Document };
    const { theme } = root.dataset;
    if (theme) newDocument.documentElement.dataset.theme = theme;
  });
})();
