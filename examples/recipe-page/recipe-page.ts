import { define, onVisible } from 'swarupa';

define('recipe-page', ({ get }) => {
  onVisible(get('rice-amount'), () => {
    import('./rice-amount.ts');
  });
});
