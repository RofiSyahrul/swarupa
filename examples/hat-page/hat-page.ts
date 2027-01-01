import { define } from 'swarupa';

define('hat-page', ({ query }) => {
  // The server sends the sizes only for some hats.
  if (query('size-guide')) import('./size-guide.ts');
});
