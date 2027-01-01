---
order: 10
---

# Getting started

Swarupa adds behavior to HTML that your server renders. You need the HTML of a component and a small script.

[Save button](../../../examples/save-button/)

This component has three parts:

- **The HTML comes from the server.** A user can use the page before the script runs. Each server language can write it.
- **The script gives `<save-button>` its behavior.** [`define()`](../api/setup/define.md) gets the name of the element and a setup function. The browser runs the setup when the element comes on the page.
- **The CSS shows a mark** if the element has the class `saved`.

Swarupa removes the listener when the element leaves the page. You write no code for that.

Now select the path for your project: [a bundler](#with-a-bundler), [a CDN](#with-a-cdn) or [Astro](#with-astro). For the code of the server, [PHP, Rails and Django](server-languages.md) has an example in each language.

## With a bundler

This path is for a project with Vite, or another tool that builds TypeScript or JavaScript.

1. Install the package, and Vite if your project does not have it:

   ```sh
   npm install swarupa
   npm install --save-dev vite
   ```

2. Put the three files of the example in one folder: `index.html`, `save-button.ts` and `save-button.css`.

3. Start Vite in this folder, and open the address that it shows:

   ```sh
   npx vite
   ```

The first two lines of `index.html` load the CSS and the script. In your project, the server renders the HTML, and its layout loads the file that your bundler built.

A browser cannot run a `.ts` file directly. Without a bundler, use the next path.

### A site with several pages

From version 0.2, the package has a separate module for each part of Swarupa. Your bundler divides them between the pages, so a small page does not load the functions of a larger one. In exchange, a page can load some more files.

If most of your pages use the same functions, one file can be better. For Vite 8, put the modules together in `vite.config.js`:

```js
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'swarupa', test: /node_modules[\\/]swarupa[\\/]/ }],
        },
      },
    },
  },
});
```

Astro does not read this file. Put the same `build` in the field `vite` of `astro.config.mjs`. The bundler still removes the functions that no page uses.

## With a CDN

This path needs no installation and no build. Save this file as `index.html`, and open it in a browser:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Save button</title>
    <style>
      save-button.saved button::after {
        content: " \2713";
      }
    </style>
    <script type="module">
      import { define, on } from 'https://cdn.jsdelivr.net/npm/swarupa@0.3';

      define('save-button', ({ host, get }) => {
        on(get('button'), 'click', () => {
          host.classList.add('saved');
        });
      });
    </script>
  </head>
  <body>
    <save-button>
      <button type="button">Save</button>
    </save-button>
  </body>
</html>
```

`@0.3` gets the newest version of 0.3. Before 1.0, a new minor version such as 0.4 [can change the API](../more/versions.md#before-10). All scripts of a page must use the same address, because two copies of the library do not know each other.

The examples of this site are in TypeScript. For a CDN, remove the types and import from this address.

## With Astro

1. Install the package:

   ```sh
   npm install swarupa
   ```

2. Write the component in `src/components/save-button.astro`. Astro renders its HTML on the server:

   ```astro
   <save-button>
     <button type="button">Save</button>
   </save-button>

   <script>
     import './save-button.client.ts';
   </script>

   <style>
     save-button:global(.saved) button::after {
       content: " \2713";
     }
   </style>
   ```

3. Write the behavior in `src/components/save-button.client.ts`:

   ```ts
   import { define, on } from 'swarupa';

   define('save-button', ({ host, get }) => {
     on(get('button'), 'click', () => {
       host.classList.add('saved');
     });
   });
   ```

4. Use the component in a page, such as `src/pages/index.astro`:

   ```astro
   ---
   import SaveButton from '../components/save-button.astro';
   ---

   <html lang="en">
     <head>
       <meta charset="utf-8" />
       <title>Save button</title>
     </head>
     <body>
       <SaveButton />
     </body>
   </html>
   ```

5. Start Astro, and open the address that it shows:

   ```sh
   npx astro dev
   ```

A larger component is in [`examples/city-filter`](../../../examples/city-filter/). The server and the script use the same filter there, so the form also works without JavaScript. The start page of this site runs it.

## Next steps

1. [Components](../guide/components.md) explains the setup and the life of a component.
2. [Signals](../guide/signals.md) and [Bindings](../guide/bindings.md) keep the page equal to your data.
3. [Lint rules](../guide/lint-rules.md) find a wrong selector before you open the browser.
