import { CITIES, matches } from '../city-filter/city-filter.ts';

export const CITIES_PAGE = {
  title: 'Cities',
  description: 'The server filters this list with the text of the form. No script is necessary.',
  path: '/cities',
};

/** What the server did with the text of the form. */
export function resultOf(city: string): string {
  if (!city) return `The server sent all ${CITIES.length} cities.`;
  const count = CITIES.filter((name) => matches(name, city)).length;
  return `The server found ${count} of ${CITIES.length} cities for “${city}”.`;
}
