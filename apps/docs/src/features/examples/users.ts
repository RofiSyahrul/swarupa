/** Invented users for the example `user-search`. A real server reads them from its database. */
const USERS = [
  'Ada',
  'Alan',
  'Bima',
  'Citra',
  'Dana',
  'Eko',
  'Femi',
  'Grace',
  'Hana',
  'Ivan',
  'Joan',
  'Kenji',
  'Lina',
  'Mateo',
  'Nadia',
  'Omar',
  'Putri',
  'Rosa',
  'Sanjay',
  'Yolanda',
].map((name, index) => ({ id: String(index + 1), name }));

export function findUsers(text: string) {
  const part = text.trim().toLowerCase();
  return part ? USERS.filter(({ name }) => name.toLowerCase().includes(part)) : [];
}
