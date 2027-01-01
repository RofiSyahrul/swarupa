import { bindInput, bindText, define, each, getJson, signal } from 'swarupa';

interface Product {
  id: number;
  name: string;
  price: number;
  kind: string;
}

define('product-list', ({ host, get }) => {
  const products = getJson<Product[]>(host, 'products');
  const input = get('input');
  const filter = signal(input.value);

  const isShown = ({ name, kind }: Product) =>
    `${name} ${kind}`.toLowerCase().includes(filter.value.trim().toLowerCase());

  bindInput(input, 'value', filter);
  each(
    get('ul'),
    () => products.filter(isShown),
    (product) => product.id,
    ({ get }, product) => {
      bindText(get('.name'), () => product.value.name);
      bindText(get('.price'), () => product.value.price);
    },
  );
});
