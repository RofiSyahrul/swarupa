/** Characters of the manga One Piece, for the example `user-search`. A real server has a database. */
const USERS = [
  'Monkey D. Luffy',
  'Marshal D. Teach',
  'Shanks',
  'Buggy',
  'Monkey D. Dragon',
  'Nerona Imu',
  'Sakazuki Akainu',
  'Koby',
  'Kuzan Aokiji',
  'Sabo',
  'Figarland Garling',
  'Figarland Shamrock',
  'Gol D. Roger',
  'Rocks D. Xebec',
  'Silvers Rayleigh',
  'Scopper Gaban',
  'Edward Newgate',
  'Charlotte Linlin',
  'Kaido',
  'Kozuki Oden',
  'Loki',
  'Joy Boy',
  'Dracule Mihawk',
  'Sengoku',
  'Dr. Vegapunk',
  'Monkey D. Garp',
  'Portgas D. Ace',
  'Portgas D. Rouge',
  'Trafalgar D. Water Law',
  'Jaguar D. Saul',
  'Nefertari D. Lily',
  'Clou D. Clover',
  'Roronoa Zoro',
  'Nami',
  'Usopp',
  'Sanji',
  'Tony Tony Chopper',
  'Nico Robin',
  'Franky',
  'Brook',
  'Jinbe',
  'Nefertari D. Vivi',
  'Boa Hancock',
  'Yamato',
  'Carrot',
].map((name, index) => ({ id: String(index + 1), name }));

/** A longer list would move the text below the example too much. */
const LIMIT = 10;

export function findUsers(text: string) {
  const part = text.trim().toLowerCase();
  return part ? USERS.filter(({ name }) => name.toLowerCase().includes(part)).slice(0, LIMIT) : [];
}
