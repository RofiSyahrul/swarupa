import { bindText, define, on, signal } from 'swarupa';

const root = document.documentElement;

const isDark = () =>
  root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;

function saveTheme(theme: string) {
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // The browser can block the storage. The theme then lasts until the page closes.
  }
}

define('theme-button', ({ get }) => {
  const message = signal('');
  bindText(get('.message'), () => message.value);
  on(get('button'), 'click', () => {
    const theme = isDark() ? 'light' : 'dark';
    root.dataset.theme = theme;
    saveTheme(theme);
    message.value = theme === 'dark' ? 'Dark theme' : 'Light theme';
  });
});
