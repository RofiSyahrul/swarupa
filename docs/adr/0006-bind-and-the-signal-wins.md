# The signal wins, and bindInput() names the property

`bindInput(element, property, signal)` connects an input with a signal that exists already, as `bind:value` does in Svelte. The alternative was a function that makes a new signal from an input. It could not use a signal from `exposeProp()`, from a row, or from another input.

- **The signal wins at the start**, as in `bindText()` and `bindAttr()`. A setup that wants the value of the server reads it: `signal(get('input').value)`. The documentation always shows this form, because `signal('')` deletes text that the user typed before the script ran.
- **The property is a real DOM property:** `value`, `valueAsNumber` or `checked`. TypeScript then knows the type, and the library does not convert values. An empty number input gives `NaN`.
- **Any object with a `value` getter and setter works.** Code can thus change a value on its way, without more API.
- A form reset does not send an `input` event. `bindInput()` thus also listens to `reset`.
