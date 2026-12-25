/** The data of the pages. The server writes it as HTML, and the cases compare the page with it. */
export interface Row {
  id: number;
  name: string;
}

export const SIZE = 1000;

export const counts = Array.from({ length: SIZE }, (_, index) => index % 10);

export const makeRows = (firstId: number): Row[] =>
  Array.from({ length: SIZE }, (_, index) => {
    const id = firstId + index;
    return { id, name: `Row ${id}` };
  });
