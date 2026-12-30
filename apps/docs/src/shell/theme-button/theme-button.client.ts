import { bindText, define, effect, on, savedSignal, signal } from 'swarupa';

const root = document.documentElement;
/** The script in the head reads the same text before the first paint. */
const saved = savedSignal('theme');

/** The choice of the reader. Without one, or with an unknown text, the page follows the system. */
const readChoice = () => (saved.value === 'dark' || saved.value === 'light' ? saved.value : null);

const isDark = () =>
  (readChoice() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) ===
  'dark';

define('theme-button', ({ get }) => {
  /** The theme of the last click. After a change in another tab, there is no message. */
  const announced = signal<string | null>(null);
  bindText(get('.message'), () => {
    if (announced.value === null || announced.value !== saved.value) return '';
    return announced.value === 'dark' ? 'Dark theme' : 'Light theme';
  });
  effect(() => {
    const theme = readChoice();
    if (theme) root.dataset.theme = theme;
    else delete root.dataset.theme;
  });
  on(get('button'), 'click', () => {
    const theme = isDark() ? 'light' : 'dark';
    saved.value = theme;
    announced.value = theme;
  });
});
