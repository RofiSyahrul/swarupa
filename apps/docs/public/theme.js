/*
 * Apply the saved theme before the first paint. The page thus does not flash in the other theme.
 * This is a classic script in its own file, because a module runs too late, and the site has no inline script.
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
    const { theme } = root.dataset;
    if (theme) event.newDocument.documentElement.dataset.theme = theme;
  });
})();
