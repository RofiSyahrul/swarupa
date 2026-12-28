# swarupa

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
