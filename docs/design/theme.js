/* Apply the saved color mode before the first paint. The page thus does not flash in the other mode. */
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {
  // The browser can block the storage. The page then follows the system.
}
