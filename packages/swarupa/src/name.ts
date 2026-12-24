/** An element in an error message: its tag and attributes, without its content. */
export const nameOf = (element: Element) => (element.cloneNode() as Element).outerHTML;
