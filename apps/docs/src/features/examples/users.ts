/** Characters of the manga One Piece, for the example `user-search`. A real server has a database. */
const USERS = [
  'Monkey D. Luffy',
  'Roronoa Zoro',
  'Nami',
  'Usopp',
  'Sanji',
  'Tony Tony Chopper',
  'Nico Robin',
  'Franky',
  'Brook',
  'Jinbe',
  'Portgas D. Ace',
  'Sabo',
  'Shanks',
  'Buggy',
  'Boa Hancock',
  'Trafalgar Law',
  'Yamato',
  'Nefertari Vivi',
  'Carrot',
  'Koby',
].map((name, index) => ({ id: String(index + 1), name }));

export function findUsers(text: string) {
  const part = text.trim().toLowerCase();
  return part ? USERS.filter(({ name }) => name.toLowerCase().includes(part)) : [];
}
