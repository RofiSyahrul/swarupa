import { bindText, define, on, signal } from 'swarupa';

define('photo-form', ({ get }) => {
  const input = get('input[type="file"]');
  const readPhoto = () => input.files?.[0];
  const photo = signal(readPhoto());

  on(input, 'change', () => {
    photo.value = readPhoto();
  });
  on(get('button'), 'click', () => {
    // This sends no event, so the signal needs the change too.
    input.value = '';
    photo.value = undefined;
  });
  bindText(get('output'), () => photo.value?.name ?? 'No photo');
});
