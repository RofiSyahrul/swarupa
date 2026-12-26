import {
  bindAttr,
  bindText,
  define,
  on,
  readFromParent,
  shareWithChildren,
  signal,
  type Token,
} from 'swarupa';

type Theme = 'light' | 'dark';

const themeToken: Token<Theme> = Symbol('theme');

define('theme-box', ({ host, get }) => {
  const theme = signal<Theme>(host.dataset.themeName === 'dark' ? 'dark' : 'light');

  shareWithChildren(host, themeToken, () => theme.value);
  bindAttr(host, 'data-theme-name', () => theme.value);
  on(get('button'), 'click', () => {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
  });
});

define('theme-label', ({ host }) => {
  const theme = readFromParent(host, themeToken);
  bindText(host, () => theme.value ?? 'none');
});
