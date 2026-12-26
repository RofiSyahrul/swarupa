export const CITIES_PAGE = {
  title: 'Cities',
  description: 'The server filters this list with the text of the form. No script is necessary.',
  path: '/cities',
};

/** The text that the server filters with, from the parameters of the address. */
export const cityIn = (parameters: URLSearchParams): string =>
  parameters.get('city')?.trim().slice(0, 100) ?? '';

/** What the server did with the text of the form. */
export const resultOf = (city: string, found: number, total: number): string =>
  city
    ? `The server found ${found} of ${total} cities for “${city}”.`
    : `The server sent all ${total} cities.`;
