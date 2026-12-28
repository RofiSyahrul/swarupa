---
"swarupa": minor
---

The first release. Swarupa adds behavior to HTML that the server renders, in under 5 KB and without dependencies.

- **Setup:** `define()` makes a component from a custom element. `on()` and `delegate()` listen to events. `onCleanup()` runs a function when the component goes away, and `onVisible()` when an element comes into view. `exposeProp()` gives a signal to other code. `readAttr()` follows an attribute, and `getJson()` reads data from the page.
- **Signals:** `signal()` and `computed()` make values, and `effect()` runs again when they change. `untracked()` reads a value and does not follow it. `flush()` runs all waiting work now.
- **Page:** `bindText()`, `bindAttr()`, `bindClass()` and `bindStyle()` keep an element equal to signals. `bindInput()` connects a form input with a signal, in both directions. `each()` keeps the rows of a list equal to an array.
- **Shared values:** `shareWithChildren()` shares a value with all components inside an element. `readFromParent()` reads it.
