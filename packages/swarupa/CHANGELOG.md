# swarupa

## 0.2.0

### Minor Changes

- [#163](https://github.com/RofiSyahrul/swarupa/pull/163) [`0738edd`](https://github.com/RofiSyahrul/swarupa/commit/0738edd595a7e16500272dedc7af9488bca09e24) - `bindAttr()` writes a boolean as `"true"` or `"false"` in an ARIA attribute, and in `draggable`, `spellcheck` and `contenteditable`. Before, `true` made the attribute empty, and `false` removed it. You do not need `String(…)` for these attributes now, but it still works. To remove one of them, return `null` in place of `false`: `hasError.value ? 'email-error' : null`, and not `hasError.value && 'email-error'`.

- [#163](https://github.com/RofiSyahrul/swarupa/pull/163) [`0738edd`](https://github.com/RofiSyahrul/swarupa/commit/0738edd595a7e16500272dedc7af9488bca09e24) - The package has separate ES modules in place of one file. On a site with several pages, a bundler can thus give each page only the functions that it uses. A page without signals loads up to 2.6 KB less, with gzip. A page that uses most functions can load up to 1.2 KB more, and some more files. `import { … } from 'swarupa'` and the file for a CDN stay the same. [Getting started](https://swarupa.sr0f.workers.dev/start/getting-started#a-site-with-several-pages) shows how to put the modules together in one file.

- [#162](https://github.com/RofiSyahrul/swarupa/pull/162) [`436d145`](https://github.com/RofiSyahrul/swarupa/commit/436d14544eb53ddd4070c78ecdcc9d09efa5451b) - A component can follow the view and the events of the browser with signals.
  
  - `readOnEvent(target, type, fn, options)` makes a read-only signal that reads a value now, and again on each event. Examples are a media query, the scroll position and `navigator.onLine`.
  - `readVisible(element, { margin })` makes a read-only signal that is `true` while an element is in view.
  - `onVisible()` accepts `{ margin }`, which says how far an element must be in view. Without it, one visible pixel is sufficient, as before.
  - `on()` and `delegate()` accept a list of event names.
  - `delegate()` accepts options. With `{ capture: true }`, it also gets an event that does not bubble, such as `toggle`.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.1.1

### Patch Changes

- [#137](https://github.com/RofiSyahrul/swarupa/pull/137) [`fe331a0`](https://github.com/RofiSyahrul/swarupa/commit/fe331a0c364533a40aaba3994fad81961442e7aa) - npm shows the provenance of this package: the commit and the workflow that built it.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.1.0

### Minor Changes

- [#134](https://github.com/RofiSyahrul/swarupa/pull/134) [`0bbf3d5`](https://github.com/RofiSyahrul/swarupa/commit/0bbf3d5b6c50954f8f29e737287d73b55cea1601) - The first release. Swarupa adds behavior to HTML that the server renders, in under 5 KB and without dependencies.
  
  - **Setup:** `define()` registers a component: a custom element and its setup function. `on()` and `delegate()` listen to events. `onCleanup()` runs a function when the current work goes away, such as a component or a row. `onVisible()` runs a function one time, when an element comes into view. `exposeProp()` makes a property on the element, so that other code can read and write a signal. `readAttr()` follows an attribute, and `getJson()` reads data from the page.
  - **Signals:** `signal()` and `computed()` make values, and `effect()` runs a function now, and again when they change. `untracked()` reads a value and does not follow it. `flush()` runs all waiting work now.
  - **Page:** `bindText()`, `bindAttr()`, `bindClass()` and `bindStyle()` keep an element equal to signals. `bindInput()` connects a form input with a signal, in both directions. `each()` keeps the rows of a list equal to an array.
  - **Shared values:** `shareWithChildren()` shares a value with all components inside an element. `readFromParent()` reads it.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!
