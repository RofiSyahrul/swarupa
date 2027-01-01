---
order: 15
---

# PHP, Rails and Django

Swarupa needs only HTML, so each server language can write a component. This page has one component, and the code of the server for PHP, Rails and Django.

[Product list](../../../examples/product-list/)

The filter also finds the kind of a product, for example `kitchen`. The server writes three parts in `<product-list>`:

- **The rows,** each with the id of its product in `data-key`. The user can read the list before the script runs.
- **The [`<template>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template),** with the markup of an empty row. [`each()`](../api/page/each.md) copies it when a row comes back after the filter.
- **The JSON,** with the data that [`getJson()`](../api/setup/get-json.md) reads. It also has the kind, which is not in the rows.

In each language below, one function or partial writes the rows and the template. The two thus stay equal.

> **The JSON must be safe.** A name with `</script>` ends the element, and the browser then runs the HTML after it. The functions of HTML, such as `htmlspecialchars()`, are not correct here, because the browser does not decode `&quot;` in a script. Each section has the correct function.

The user can read all of the JSON. Send only the fields that the component needs.

## The script

The script and the CSS are the same for each server. There are two ways to load them:

- **With [a bundler](getting-started.md#with-a-bundler),** load the file that it built.
- **With [a CDN](getting-started.md#with-a-cdn),** save the script as `product-list.js`. Remove the types: the `interface`, `<Product[]>` and `: Product`. Then import from the address of the CDN.

The sections below use the second way.

## PHP

Put `product-list.js` and `product-list.css` next to this file. We ran it with PHP 8.6.

`products.php`:

```php
<?php
$products = [
    ['id' => 1, 'name' => 'Straw hat', 'price' => 25, 'kind' => 'clothes'],
    ['id' => 2, 'name' => 'Cooking pot', 'price' => 40, 'kind' => 'kitchen'],
    ['id' => 3, 'name' => 'Frying pan', 'price' => 30, 'kind' => 'kitchen'],
];

function html(mixed $value): string
{
    return htmlspecialchars((string) $value);
}

// Without a product, it returns the row of the template.
function product_row(?array $product = null): string
{
    $key = $product ? ' data-key="' . html($product['id']) . '"' : '';
    $name = html($product['name'] ?? '');
    $price = html($product['price'] ?? '');

    return <<<HTML
        <li{$key}>
          <span class="name">{$name}</span>:
          $<span class="price">{$price}</span>
        </li>
        HTML;
}
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Products</title>
    <link rel="stylesheet" href="/product-list.css">
    <script type="module" src="/product-list.js"></script>
  </head>
  <body>
    <product-list>
      <label>Filter <input type="search" autocomplete="off"></label>
      <ul aria-label="Products">
        <template><?= product_row() ?></template>
        <?= implode(array_map(product_row(...), $products)) ?>
      </ul>
      <script type="application/json" data-json="products">
        <?= json_encode($products, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?>
      </script>
    </product-list>
  </body>
</html>
```

- [`JSON_HEX_TAG`](https://www.php.net/manual/en/json.constants.php) writes `<` and `>` as `\u003C` and `\u003E`.
- `JSON_THROW_ON_ERROR` gives an error for a text that is not correct UTF-8. Without it, the JSON is empty.

## Rails

The model `Product` has the fields `name`, `price` and `kind`. The route is `resources :products, only: :index`. We ran this with Rails 8.1 and its default import map.

`app/controllers/products_controller.rb`:

```ruby
class ProductsController < ApplicationController
  def index
    @products = Product.order(:id)
  end
end
```

`app/views/products/index.html.erb`:

```erb
<product-list>
  <label>Filter <input type="search" autocomplete="off"></label>
  <ul aria-label="Products">
    <template><%= render "product", product: nil %></template>
    <%= render @products %>
  </ul>
  <script type="application/json" data-json="products">
    <%= raw json_escape(@products.to_json(only: %i[id name price kind])) %>
  </script>
</product-list>
```

`app/views/products/_product.html.erb`:

```erb
<%= tag.li data: { key: product&.id } do %>
  <span class="name"><%= product&.name %></span>:
  $<span class="price"><%= product&.price %></span>
<% end %>
```

- [`json_escape()`](https://api.rubyonrails.org/classes/ERB/Util.html#method-c-json_escape) makes the JSON safe. `raw` then stops the escape for HTML, which would change each `"`. Do not use `raw` without `json_escape()`.
- `tag.li` writes no `data-key` if the key is `nil`.

To load the script, put `product-list.js` in `app/javascript/`, and the CSS in `app/assets/stylesheets/`. Then add two lines.

`config/importmap.rb`:

```ruby
pin "product-list"
```

`app/javascript/application.js`:

```js
import "product-list"
```

## Django

The app `shop` has the model `Product`, with the fields `name`, `price` and `kind`. It is in `INSTALLED_APPS`, and `urls.py` has a path to the view. We ran this with Django 6.1.

The filter [`json_script`](https://docs.djangoproject.com/en/stable/ref/templates/builtins/#json-script) of Django writes safe JSON, but it cannot write the attribute `data-json`. This tag does the same with `data-json`.

`shop/templatetags/data_json.py`, next to an empty `__init__.py`:

```python
import json

from django import template
from django.core.serializers.json import DjangoJSONEncoder
from django.utils.html import format_html
from django.utils.safestring import mark_safe

register = template.Library()

ESCAPES = {ord("<"): "\\u003C", ord(">"): "\\u003E", ord("&"): "\\u0026"}


@register.simple_tag
def data_json(name, value):
    text = json.dumps(value, cls=DjangoJSONEncoder).translate(ESCAPES)
    return format_html(
        '<script type="application/json" data-json="{}">{}</script>',
        name,
        mark_safe(text),
    )
```

`shop/views.py`:

```python
from django.shortcuts import render

from .models import Product


def products(request):
    rows = Product.objects.order_by("id").values("id", "name", "price", "kind")
    return render(request, "shop/products.html", {"products": list(rows)})
```

`shop/templates/shop/products.html`:

```jinja
{% load data_json static %}
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Products</title>
    <link rel="stylesheet" href="{% static 'shop/product-list.css' %}">
    <script type="module" src="{% static 'shop/product-list.js' %}"></script>
  </head>
  <body>
    <product-list>
      <label>Filter <input type="search" autocomplete="off"></label>
      <ul aria-label="Products">
        <template>{% include "shop/product.html" only %}</template>
        {% for product in products %}
          {% include "shop/product.html" %}
        {% endfor %}
      </ul>
      {% data_json "products" products %}
    </product-list>
  </body>
</html>
```

`shop/templates/shop/product.html`:

```jinja
{% load l10n %}
<li {% if product %}data-key="{{ product.id|unlocalize }}"{% endif %}>
  <span class="name">{{ product.name }}</span>:
  $<span class="price">{{ product.price|unlocalize }}</span>
</li>
```

[`unlocalize`](https://docs.djangoproject.com/en/stable/topics/i18n/formatting/#std-templatefilter-unlocalize) keeps a number equal to the JSON. Without it, some settings of Django write `1234` as `1,234`, and the key is then different.

Put the script and the CSS in `shop/static/shop/`.

## Next steps

1. [Components](../guide/components.md#start-from-the-html-of-the-server) has the other places for the first state, such as a text or a [`data-*`](https://developer.mozilla.org/docs/Web/HTML/How_to/Use_data_attributes) attribute.
2. [Lists](../guide/lists.md) explains how to add, change and sort rows.
3. [Lint rules](../guide/lint-rules.md) says which rules you can use with the templates of your server.
