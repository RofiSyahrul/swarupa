export interface Planet {
  name: string;
  /** In kilometers. */
  diameter: number;
  /** From the sun, in millions of kilometers. */
  distance: number;
  /** In days on Earth. */
  year: number;
}

export type Column = keyof Planet;

export interface View {
  /** The text of the filter. */
  text: string;
  /** The name of a column. With "-" before it, the largest value comes first. */
  sort: string;
}

export const START_SORT = 'distance';

const isDown = (sort: string) => sort.startsWith('-');
const columnOf = (sort: string) => (isDown(sort) ? sort.slice(1) : sort) as Column;

/** The planets that match the filter, in the sequence of the sort. */
export function planetsOf(planets: Planet[], { text, sort }: View): Planet[] {
  const column = columnOf(sort);
  const part = text.trim().toLowerCase();
  const sorted = planets
    .filter(({ name }) => name.toLowerCase().includes(part))
    .sort((a, b) => (a[column] < b[column] ? -1 : 1));
  return isDown(sort) ? sorted.reverse() : sorted;
}

/** The sort after a click on the name of a column. */
export const nextSort = (sort: string, column: Column) => (sort === column ? `-${column}` : column);

/** The value of `aria-sort` for a column. */
export function directionOf(sort: string, column: Column) {
  if (columnOf(sort) !== column) return null;
  return isDown(sort) ? 'descending' : 'ascending';
}

/** The parameters of the address that shows this view. */
export function queryOf({ text, sort }: View): string {
  const parameters = new URLSearchParams();
  if (text.trim()) parameters.set('planet', text.trim());
  if (sort !== START_SORT) parameters.set('sort', sort);
  return parameters.size > 0 ? `?${parameters}` : '';
}

export const countOf = (count: number) => (count === 1 ? '1 planet' : `${count} planets`);

/** The text of a cell: "12,756". */
export const textOf = (value: string | number) => value.toLocaleString('en');
