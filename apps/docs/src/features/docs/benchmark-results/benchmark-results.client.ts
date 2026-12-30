import { bindAttr, bindGroup, define, signal } from 'swarupa';

define('benchmark-results', ({ get, queryAll }) => {
  const boxes = queryAll('input');
  const visible = signal(boxes.filter((box) => box.checked).map((box) => box.value));

  bindGroup(get('fieldset'), visible);
  for (const row of queryAll('tr[data-library]')) {
    bindAttr(row, 'hidden', () => !visible.value.includes(row.dataset.library ?? ''));
  }
});
