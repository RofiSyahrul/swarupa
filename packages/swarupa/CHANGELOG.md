# swarupa

## 0.3.2

### Patch Changes

- [#200](https://github.com/RofiSyahrul/swarupa/pull/200) [`fbfca68`](https://github.com/RofiSyahrul/swarupa/commit/fbfca683ae7d76bcde1986795da03d52bde98ead) - `bindInput()` with `'valueAsNumber'` clears the input for `NaN` also in Safari 18.0 and older. There, the input kept its old number.

- [#212](https://github.com/RofiSyahrul/swarupa/pull/212) [`2a0588d`](https://github.com/RofiSyahrul/swarupa/commit/2a0588d3b906b20b3843de83d6caa3b4d52a1b2e) - When `each()` moves a row in Firefox, a `<textarea>` in it now keeps the focus. Firefox 150 and later lost it.

- [#211](https://github.com/RofiSyahrul/swarupa/pull/211) [`f425c0e`](https://github.com/RofiSyahrul/swarupa/commit/f425c0e367f0764b45715703f2317e73bcfbbcdf) - After the Back button, `savedSignal()` has the newest value in Firefox and Safari. There, it kept its old value when a later page of the same tab changed it. In Firefox, this does not work with `sessionStorage`. If the browser blocks the storage later, the signal keeps its value, and does not become `null`.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.3.1

### Patch Changes

- [#187](https://github.com/RofiSyahrul/swarupa/pull/187) [`ad2dfae`](https://github.com/RofiSyahrul/swarupa/commit/ad2dfae94f5bc823453d3844c234135350446fc1) - The documentation is at [swarupa.dev](https://swarupa.dev). The links in the README and on npm go to the new address. The old address redirects to it.

- [#191](https://github.com/RofiSyahrul/swarupa/pull/191) [`f42067f`](https://github.com/RofiSyahrul/swarupa/commit/f42067f5dba1e5f59be35d3fa0bad8a067434238) - npm finds the packages with more words, such as `custom-elements`, `signals` and `eslint-plugin`. The README of `swarupa` links to a new page: [Use Swarupa with an AI agent](https://swarupa.dev/start/ai-agents).

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

## 0.3.0

### Minor Changes

- [#173](https://github.com/RofiSyahrul/swarupa/pull/173) [`e4baa36`](https://github.com/RofiSyahrul/swarupa/commit/e4baa3682d2532b4069878cc08e79b4220112615) - `bindGroup(element, signal)` connects a full group with one signal, in both directions. For the radio buttons of a `<fieldset>`, the signal has a text. For its checkboxes, or for a `<select multiple>`, the signal has an array.

- [#179](https://github.com/RofiSyahrul/swarupa/pull/179) [`0caee1c`](https://github.com/RofiSyahrul/swarupa/commit/0caee1c57cab5dfdca5cade390663a2a959a39d4) - A component can be a form field: `define(tag, setup, { formAssociated: true })`. The form sends its value. The browser checks it. The setup then also gets the `internals` of the component, with `setFormValue()` and `setValidity()`.

- [#172](https://github.com/RofiSyahrul/swarupa/pull/172) [`5440100`](https://github.com/RofiSyahrul/swarupa/commit/5440100f9f806fa197fef5c8183444e164c721fc) - The new function `getAbortSignal()` gives an `AbortSignal` that aborts when the effect runs again, or when the component leaves the page. An old request thus never replaces a newer one.

- [#172](https://github.com/RofiSyahrul/swarupa/pull/172) [`5440100`](https://github.com/RofiSyahrul/swarupa/commit/5440100f9f806fa197fef5c8183444e164c721fc) - The new function `savedSignal()` makes a signal that the browser saves in `localStorage`, `sessionStorage` or another storage. It follows the changes of the other tabs.

### Patch Changes

- [#176](https://github.com/RofiSyahrul/swarupa/pull/176) [`44b97be`](https://github.com/RofiSyahrul/swarupa/commit/44b97be52687a3bb815c348bad941f37d455886a) - When the result of a `computed()` stays the same, Swarupa usually checks only one of its effects. Before, it checked each effect. The sequence of the effects in a batch can change, which the documentation never promised.

- [#183](https://github.com/RofiSyahrul/swarupa/pull/183) [`89f08e5`](https://github.com/RofiSyahrul/swarupa/commit/89f08e5553498d990b633d47c5fff0b9c507cc55) - Effects start faster after a change. In our benchmark, a change that starts 10,000 effects takes about 17% less time.

- [#173](https://github.com/RofiSyahrul/swarupa/pull/173) [`e4baa36`](https://github.com/RofiSyahrul/swarupa/commit/e4baa3682d2532b4069878cc08e79b4220112615) - `bindInput()` keeps a `<textarea>` equal to its signal, also when code replaces the text in the element, for example with `textContent`. Before, the element then showed a text that the signal did not have.

- [#175](https://github.com/RofiSyahrul/swarupa/pull/175) [`a0cfb06`](https://github.com/RofiSyahrul/swarupa/commit/a0cfb067288dd9de14f8395444486271033b5762) - A component needs about 30% less JavaScript memory, and a row of `each()` about 24% less.

Thanks to [@RofiSyahrul](https://github.com/RofiSyahrul)!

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
