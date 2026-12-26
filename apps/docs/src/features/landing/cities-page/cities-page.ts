import { CITIES } from 'swarupa-examples/city-filter/cities.ts';
import { matches } from 'swarupa-examples/city-filter/city-filter.shared.ts';

export const CITIES_PAGE = {
  title: 'Cities',
  description: 'The server filters this list with the text of the form. No script is necessary.',
  path: '/cities',
};

/** The text that the server filters with, from the parameters of the address. */
export const cityIn = (parameters: URLSearchParams): string =>
  parameters.get('city')?.trim().slice(0, 100) ?? '';

/** What the server did with the text of the form. */
export function resultOf(city: string): string {
  if (!city) return `The server sent all ${CITIES.length} cities.`;
  const count = CITIES.filter((name) => matches(name, city)).length;
  return `The server found ${count} of ${CITIES.length} cities for “${city}”.`;
}
