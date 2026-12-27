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
];

export function findUsers(text: string): string[] {
  const part = text.trim().toLowerCase();
  return part ? USERS.filter((name) => name.toLowerCase().includes(part)) : [];
}
