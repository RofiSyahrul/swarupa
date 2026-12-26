import { type Column, type Planet, START_SORT, type View } from './planet-table.shared.ts';

/** The server has the data. It gives the planets to the script as JSON. */
export const PLANETS: Planet[] = [
  { name: 'Mercury', diameter: 4879, distance: 57.9, year: 88 },
  { name: 'Venus', diameter: 12104, distance: 108.2, year: 224.7 },
  { name: 'Earth', diameter: 12756, distance: 149.6, year: 365.2 },
  { name: 'Mars', diameter: 6792, distance: 228, year: 687 },
  { name: 'Jupiter', diameter: 142984, distance: 778.5, year: 4331 },
  { name: 'Saturn', diameter: 120536, distance: 1432, year: 10747 },
  { name: 'Uranus', diameter: 51118, distance: 2867, year: 30589 },
  { name: 'Neptune', diameter: 49528, distance: 4515, year: 59800 },
];

export const COLUMNS: { name: Column; title: string }[] = [
  { name: 'name', title: 'Planet' },
  { name: 'diameter', title: 'Diameter, km' },
  { name: 'distance', title: 'Distance, million km' },
  { name: 'year', title: 'Year, days' },
];

const SORTS = COLUMNS.flatMap(({ name }) => [name, `-${name}`]);

/** The view that an address shows. */
export function readView(parameters: URLSearchParams): View {
  const sort = parameters.get('sort') ?? '';
  return {
    text: parameters.get('planet')?.slice(0, 100) ?? '',
    sort: SORTS.includes(sort) ? sort : START_SORT,
  };
}
