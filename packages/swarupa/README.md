# Swarupa

A tiny UI framework for HTML that the server renders. The name is Sanskrit for "one's own form". The HTML keeps its form, and the script adds only the behavior.

```ts
import { define, on } from 'swarupa';

define('save-button', ({ host, get }) => {
  on(get('button'), 'click', () => host.classList.add('saved'));
});
```

```html
<save-button><button>Save</button></save-button>
```

## API

| Export | Purpose |
|---|---|
| `define(tag, setup)` | Registers a component. `setup` gets the context: `host` and the three functions below. |
| `host` | The element of the component. |
| `get(selector)` | The only element that matches the CSS selector. Throws an error if there is none, or more than one. |
| `query(selector)` | The only element that matches, or `null`. Throws an error if there is more than one. |
| `queryAll(selector)` | An array of all elements that match, in document order. |
| `on(target, type, handler, options?)` | Listens to an element, the document, the window or a media query. Returns a function that removes the listener. |
| `delegate(root, type, selector, handler)` | Listens on `root` for events in elements that match `selector`: `root` itself, or an element at any depth in it. `handler` gets the event and the match, with the type of the selector. Returns a function that removes the listener. |
| `onCleanup(fn)` | Runs `fn` when the current scope goes away. Outside a scope it does nothing. |
| `onVisible(element, fn)` | Runs `fn` one time in the current scope, when the element comes into view. Returns a function that cancels it. |
| `signal(initial)` | Makes a value that remembers which effects read it. Read and write it with `.value`. |
| `computed(fn)` | A read-only value that comes from other signals. Calculates only when code reads it, and keeps the result until a signal changes. |
| `readAttr(element, name)` | A read-only signal with the text of an attribute, or `null` without the attribute. It follows changes by other code. Stops with the current scope. |
| `effect(fn)` | Runs `fn` immediately, and again when a signal that it read changes. Stops with the current scope. Returns a function that stops it. |
| `untracked(fn)` | Calls `fn` and returns its result. The current effect or computed value does not follow the signals that `fn` reads. |
| `flush()` | Runs all waiting setups, cleanups and effects now, until none waits. Use it before you measure the page, and in tests. While the browser loads the HTML, components do not start or stop. Throws an error in a setup, an effect, a computed value or a cleanup. |
| `bindText(element, fn)` | Keeps the text of the element equal to the result of `fn`. Throws an error if the element has child elements. Returns a function that stops it, as do the next three. |
| `bindAttr(element, name, fn)` | Keeps an attribute equal to the result. `false` and `null` remove it. `true` sets it empty. For `aria-pressed="false"`, give the text `'false'`. |
| `bindClass(element, name, fn)` | Adds the class when the result is true, and removes it when not. |
| `bindStyle(element, name, fn)` | Keeps a style or a CSS variable of an HTML, SVG or MathML element equal to the result. Write the name as in CSS: `background-color`. |
| `bindInput(element, property, signal)` | Keeps `value`, `valueAsNumber` or `checked` of an input equal to a signal, in both directions. The signal wins at the start. Returns a function that stops it. |
| `each(list, items, key, setup)` | Keeps one row in `list` for each item. A row with the same key keeps its element. |
| `exposeProp(host, name, initial)` | Makes a signal, and a property on `host` that reads and writes it. |
| `shareWithChildren(host, token, fn)` | Shares the result of `fn` with the components at any depth inside `host`. Stops with the current scope. |
| `readFromParent(host, token)` | A read-only signal with the value of the nearest parent, at any depth, that shares one for the token, or `undefined`. |
| `getJson(root, name)` | Returns the data of the JSON that the build put in `<script type="application/json" data-json="<name>">`. |

These types are for TypeScript only:

| Type | Purpose |
|---|---|
| `SetupContext<Host>` | What a setup gets: `host`, `get()`, `query()` and `queryAll()`. The setup of a row in `each()` gets it too. |
| `Signal<T>` | A signal that code can read and write. |
| `ReadonlySignal<T>` | A signal that code can only read: from `computed()`, `readAttr()` or `readFromParent()`, or the item of a row. |
| `Token<T>` | A symbol that names a shared value of the type `T`. |

There is no `batch()`. A change never starts an effect immediately: the effect waits for a microtask or for `flush()`. Many changes thus start an effect only one time.

Node has no `reportError()`. For tests, [`swarupa-testing`](../swarupa-testing/README.md) adds it.

## How it works

### Scopes

A scope remembers how to undo work. `src/scope.ts` has all the code.

An **owner** is an object that can have a list of cleanups: a scope, an effect or a computed value.

1. `createScope()` makes an owner. The browser can free the list together with the owner.
2. `scope.run(fn)` makes this owner the current one, then calls `fn`.
3. `onCleanup()` adds a function to the list of the current owner. It needs no argument, because JavaScript runs one function at a time. The first call makes the list, so an owner without work has none.
4. `runWith()` keeps the previous owner in a local variable and puts it back in a `finally` block. Each call has its own variable. Scopes can thus run inside other scopes, and an error does not leave an incorrect owner behind.
5. `scope.dispose()` removes the functions from the end of the list and calls each one. Later work can depend on earlier work, so the last work is undone first.
6. If a cleanup throws an error, `undoWork()` gives the error to `reportError()` and continues. If `reportError()` throws, the other cleanups still run. The caller then gets the first error.

### Components and the queue

`src/define.ts` connects a setup function to an element. `src/queue.ts` decides when the setup runs.

1. The browser tells an element when it comes on the page and when it leaves. Each time, the element adds a job to one queue that all components share.
2. The first job in an empty queue starts a microtask. The other jobs join the same batch. While the browser loads the HTML, the microtask comes later, as the text below says.
3. The microtask starts after the current code, before the browser paints. It takes the list and empties the queue. A component that a setup adds thus goes into a new batch.
4. Elements that are not on the page now stop: their scope runs its cleanups.
5. The other elements go into document order, so a parent is before its children. Then each one starts: its setup runs in its scope.
6. Before each start, the queue checks again that the element is on the page. The setup of a parent can remove a child.

While the browser loads the HTML, a component can be on the page without its content. The components thus wait in the queue until `document.readyState` is no longer `loading`. A script with `async`, or an `import()` in a classic script, can run this early. A normal `<script type="module">` runs later, so its components do not wait.

**Limit:** on a slow page, no component starts before the last part of the HTML comes. If the user stops the loading, WebKit keeps the state `loading`, and the components do not start. After `document.open()`, components wait until `document.close()`.

**Limit:** the order is correct only in one batch. Two script files can define a parent and its child at different times. Do not write a component that requires its parent to be ready first. [Shared values](#shared-values) work in each sequence.

### Flush

`flush()` in `src/flush.ts` runs the two waiting lists now: first the components, then the effects. It repeats this until both are empty. While the browser loads the HTML, it runs only the effects, and the components [stay in the queue](#components-and-the-queue).

1. A call in a setup, an effect, a computed value or a cleanup is an error. The current work is not complete there, so `flush()` cannot do all the waiting work.
2. The error goes the same way as each other error in that code. The other components and effects continue.
3. `src/scope.ts` remembers if such work runs. An event handler can thus call `flush()`, but not when an effect starts the event, for example with `element.focus()`.
4. The waiting work gets no owner from the caller, as in a microtask.

### Endless loops

An effect or a setup can start another batch: it changes a signal, or adds a component. If this never ends, the page does not respond. `src/batches.ts` thus gives each batch a number: the number of the batch that started it, plus one. Components and effects count together. A batch that other code starts, such as an event handler, begins at 0. Many separate changes are thus not a loop.

1. After 100 batches in a row, the next change of a signal throws an error. The signal keeps its value, so no reader has an old one. The stack trace shows the line of the change.
2. A component that comes on the page after 101 batches does not start. It can start when it comes on the page again.
3. `reportError()` gets an error with the name of the first component that does not start. The others give no error, because an error handler of the page can add components too.
4. The second limit is higher, so a loop through a signal and a component gives the error at the change of the signal.
5. A loop can also go through other code that waits for a microtask, such as a `MutationObserver`. Between two batches, no batch waits then. A second count thus has a limit of 10,000 batches in one task. From 1,000 batches, it goes back to 0 in the next task, which an endless loop never reaches. The batches that `flush()` runs do not count.
6. An active component can always move or stop. Its cleanups run, but a change of a signal in a cleanup is also an error at the limit.

**Limit:** a setup that adds two copies of its own component still blocks the page. The number of components doubles in each batch, so the count never gets to 100. A loop through a function of a `MutationObserver` that calls `flush()` also blocks the page.

### Moved elements

A page navigation can remove an element and put it back. The browser reports this as two events, but the component must keep its state.

The queue does not look at the events. It looks at the position of the element when the microtask runs:

| In the microtask | Not active | Active |
|---|---|---|
| On the page | Run the setup | Keep the state. The element only moved. |
| Not on the page | Do nothing | Run the cleanups |

Each component has one job, and the queue is a `Set`. A moved element is thus in the queue one time.

If the element returns in a later task, its cleanups ran already. The setup then runs again.

### Setup errors

One broken component must not stop the others.

1. If a setup throws an error, the component gives the error to `reportError()`. The browser shows it in the console.
2. The scope runs the cleanups that the setup added before the error.
3. The HTML from the server stays on the page, and the queue continues with the next component.
4. The component counts as active. It thus does not try again when it only moves. It tries again when it leaves and returns in a later task.
5. If `reportError()` throws an error, as in some tests, all cleanups of the component still run. Then the batch stops. The other components go into the next one.

### Listeners

`src/events.ts` has the two functions.

1. `on()` adds a listener, and gives its removal to `onCleanup()`. The listener goes away with the component.
2. It uses the same `options` to add and to remove. For a browser, a `capture` listener and a normal listener are different.
3. It also returns the removal function. Code outside a component has no scope, so it must call this function itself.
4. `delegate()` uses one `on()` listener for many children. It also works for children that come later.
5. `closest()` finds the nearest match, from the target of the event up through its parents. It does not stop at the root, so `delegate()` rejects a match that the root does not contain.

### Queries

`createContext()` in `src/define.ts` makes the three functions that find elements in a component. The names and the results are the same as in Testing Library:

| Function | No match | One match | Two or more |
|---|---|---|---|
| `get()` | Error | The element | Error |
| `query()` | `null` | The element | Error |
| `queryAll()` | `[]` | An array | An array |

1. The argument is a CSS selector. The functions search in the component only. In the setup of a row, they search in that row only.
2. One match is the rule, because a selector such as `button` can also find an element of a nested component. The error shows the selector and the number of matches. Then write a longer selector: `.bar button`.
3. Each call searches again. It thus also finds an element that came after the setup.
4. Use the simplest clear selector: a tag, then a class, then a `data-*` attribute for repeated parts.
5. The selector gives the TypeScript type. `get('.bar button')` is an `HTMLButtonElement`. A selector without a tag at its end gives an `HTMLElement`. `src/types.ts` reads the tag from the selector.

**Limit:** a selector can match one incorrect element. `bindText()` finds this error only if the element has child elements. Test the result on the page.

### Elements that come into view

`onVisible()` in `src/visible.ts` uses one `IntersectionObserver` for all elements, because each observer has a cost.

1. A `WeakMap` keeps the functions for each element. The browser can free an element that is not in use.
2. When the element comes into view, its functions run and the observation stops.
3. A function that throws an error does not stop the others. The error goes to `reportError()`.
4. `fn` runs in the scope of the caller. `onCleanup()` in `fn` thus works.
5. When a scope goes away, only its function is removed. The observation stops when the element has no functions left.

### Signals and effects

A signal is a value that remembers its readers. An effect is a function that runs again when a signal changes. `src/signals.ts` has all the code.

A **source** is a value that code can follow: a signal or a computed value. A **reader** follows sources: an effect or a computed value.

1. `effect(fn)` makes an object for the effect. Each run makes this object the current reader, calls `fn`, then puts the previous reader back. This is the same method as in a scope.
2. The getter of `.value` connects the source with the current reader. A read outside a reader connects nothing.
3. The setter of `.value` stops if the value is the same (`Object.is`). If not, it calls `notify()` of each reader. An effect then goes into one waiting list that all signals share.
4. The first waiting effect starts a microtask. Many changes before the microtask thus start an effect only one time.
5. The microtask empties the waiting list, then checks each effect. An effect runs only if a source is different from what its last run read. A source that throws an error always counts as different. A change that an effect makes goes into a new batch. An effect that still waits in this batch uses the change in this batch. If an error stops the batch, the other effects go into the next one.
6. An effect stops when its scope goes away. It leaves all its sources, so the browser can free it.
7. Each effect is an owner, and `fn` runs with it. The effect undoes this work before each run and when it stops. Use `onCleanup()` in an effect to undo the work of the last run. An effect in an effect stops in the same way.
8. If a run throws an error, the effect gives the error to `reportError()`. The caller and the other effects continue. The effect keeps the sources that it read before the error, so the next change starts it again.
9. A change by an effect can start another batch. The section "Endless loops" has the limit.

### Shared methods

Signals, computed values and effects are classes in `src/signals.ts`. The classes are internal: `signal()`, `computed()` and `effect()` make the objects.

1. A function that returns an object with functions makes new functions for each object. All objects of a class share one set of methods. With 10,000 signals, this is the largest difference in speed.
2. Each class sets all its fields when it makes an object. The objects then have the same fields in the same sequence, and the browser can read them faster.
3. A run makes no new function, except to undo work. `runReader()` sets the current reader and the current owner, calls `fn`, and puts the previous ones back.

### Links

A link connects one source with one reader. It also keeps the value that the reader got.

1. Each link is in two linked lists: the sources of the reader, and the readers of the source. To remove a link, the code does not search a list.
2. The list of sources has the sequence of the reads. In a run, a cursor goes through this list.
3. At each read, the run looks at the link after the cursor. If the link has the correct source, the run uses it again. Most runs read the same sources in the same sequence, so they make no new links.
4. If there is no such link, the run adds a new one at the cursor. A repeated read usually adds none.
5. After the run, the reader removes all links after the cursor. It thus follows only the sources that its last run read.
6. `fn` can change a source that it read already. The effect then always runs again, because a part of the run used the old value.

The check before a run uses the same list. `hasChanged()` compares each source with the value in its link, in the sequence of the reads. It stops at the first difference. A later source can depend on an earlier one, for example in `if (user.value) show(user.value.name)`.

If the last run read only signals, the reader also keeps the link of the first signal that changed. `hasChanged()` compares this link first. If its value is different, a reader of 1,000 signals needs only one comparison. After a run that read a computed value, only the sequence counts. A computed value can stop the reader, or give a signal its old value again.

A signal can change and get its old value again before the microtask. Its effects then do not run.

### Computed values

`computed()` in `src/signals.ts` makes a value that comes from other sources. It is a reader and also a source.

1. A change does not calculate. It only marks the result as `stale` and tells the readers. The message goes down the full chain before an effect runs, so an effect never gets an old result.
2. A read of a stale value does the same check as an effect. After the first calculation, it calls `fn` only if one of its sources is different, or if `fn` changed a source itself. The other reads get the kept result.
3. If the new result is the same as the old one, the readers see no difference and do not run.
4. A computed value tells its readers one time, until code reads it again. In a **diamond**, two or more paths lead to the same computed value. Without this rule, the work multiplies at each level.
5. If `fn` throws an error, the reader gets the error. The computed value keeps the error in the same way as a result, until a source changes. A computed value that reads itself is also an error.
6. A computed value is an owner, as an effect is. `onCleanup()` in `fn` runs before the next calculation, and when the computed value stops.
7. When the scope around it goes away, a computed value leaves its sources. A signal that lives longer thus does not keep the component in memory. After that, no signal tells it about a change, so it calculates at each read.

**Limits:**

- A chain can have about 1,000 computed values. A longer one can be too deep for the call stack of the browser.
- Do not change a source in `fn`. The computed value does not calculate again after this change, so its result can be old. Use an effect.

### Bindings and properties

A binding connects one part of the page to signals. `src/bindings.ts` has `bindText()`, `bindAttr()`, `bindStyle()` and `bindClass()`.

1. Each binding is one effect. It thus follows the signals that `fn` reads, and stops with the component.
2. `bindText()` and `bindAttr()` compare the result with the page first. They write only a different value. `bindStyle()` compares with its last value, because a browser can round a number. Its first run can thus write a value from the server again.
3. `bindText()` throws an error if the element has child elements when it starts. New text deletes child elements. The selector is probably incorrect.
4. A binding is a separate export, not a part of the setup context. The bundler removes the bindings that a page does not use.

`exposeProp()` in `src/expose-prop.ts` lets other code change a component: `element.value = 67`.

1. It makes a signal, then defines a getter and a setter on the element. They read and write the signal.
2. The setup waits for a microtask, so a parent can set the property before it exists. `exposeProp()` finds this value and keeps it.
3. The component can leave the page and return. The new setup gets the same signal from a `WeakMap`. It thus has the last value, and an effect of other code still follows the property.
4. The TypeScript type of the element must have the property. The component adds this type to `HTMLElementTagNameMap`, so `get('count-up').value` in other code has the correct type:

```ts
interface CountUpElement extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'count-up': CountUpElement;
  }
}
```

### Attributes

`readAttr()` in `src/read-attr.ts` makes a signal that follows an attribute, on each element. `bindAttr()` is for the other direction: it writes an attribute.

```ts
const open = readAttr(get('details'), 'open');
effect(() => {
  host.classList.toggle('is-open', open.value !== null);
});
```

1. The value is the text of the attribute. An `open` attribute without a value gives `''`, so compare `.value` with `null`. The signal itself is an object, so `if (open)` is always true.
2. A `MutationObserver` reads the attribute again after each change. Each call has its own observer, because an observer cannot stop for only one element.
3. The observer watches all attributes. HTML ignores the case of a name such as `tabIndex`, but the filter of the observer does not.
4. The function returns an object that has only a getter, so code cannot write it.
5. When the scope goes away, the observer stops and the signal keeps its last value. A new setup makes a new signal.
6. Outside a scope, nothing stops the observer. It then lives as long as the element.

**Limits:**

- The browser reports a change in a microtask. `flush()` does not wait for it, so the signal has the old value until then.
- Do not set the attribute to a new value each time in an effect that follows it. This is an endless loop without an error.

### Form inputs

`bindInput()` in `src/bind-input.ts` connects a property of an input, a textarea or a select with a signal.

```ts
const input = get('input.name');
const name = signal(input.value);
bindInput(input, 'value', name);
```

1. The signal wins at the start. Start it from the input, as in the example. `signal('')` deletes a text that the user typed before the script ran.
2. The `input` event writes the property into the signal. An effect writes a change of the signal into the property.
3. The signal can be an object with a `value` getter and setter. If the setter changes the value, the input shows the result at the `change` event. The cursor thus stays while the user types.
4. A form reset changes the input after its event. `bindInput()` reads the input in the next task. If code changed the signal after the event, the signal wins. `bindInput()` listens on the root of the input, because a component can move to another form.
5. A `MutationObserver` follows the options of a select. `bindInput()` thus works before or after `each()` makes them. If the option of the signal goes away, the select has no selection.
6. If the browser refuses a value, the signal keeps it. An example is 500 in a range with a maximum of 100.

**Limits:**

- `flush()` does not wait for a form reset or for new options.
- `bindInput()` does not follow code that writes the property of the input. Write the signal. Code that simulates a user must send an `input` event. After only a `change` event, the input shows the signal again.
- Call `bindInput()` when the input is on the page. Without that, or after a move into another shadow root, it does not see a form reset.
- `bindInput()` does not support groups of radio buttons or checkboxes, `<select multiple>` and file inputs.

### Shared values

`shareWithChildren()` and `readFromParent()` in `src/shared-values.ts` give a value to the components inside a host, without a property on each one. The two components use the same token:

```ts
import { bindText, define, readFromParent, shareWithChildren, signal, type Token } from 'swarupa';

const theme: Token<'light' | 'dark'> = Symbol('theme');

define('theme-box', ({ host }) => {
  const mode = signal<'light' | 'dark'>('dark');
  shareWithChildren(host, theme, () => mode.value);
});

define('theme-label', ({ host, get }) => {
  const mode = readFromParent(host, theme);
  bindText(get('output'), () => mode.value ?? 'none');
});
```

1. `shareWithChildren()` keeps a computed value for the element and the token in a `WeakMap`. The children thus follow the signals that `fn` reads.
2. `readFromParent()` goes up from the parent element of `host`, and stops at the first element with a value for the token. A component can thus read the value of its parent and share a different one.
3. A child can start before its parent, or move to another one. `readFromParent()` thus keeps the nearest parent in a signal, and searches again at the end of each batch of the queue. `shareWithChildren()` starts a batch when it begins and when it stops.
4. The search is one pass after all setups. An effect thus never gets the value of a parent whose setup threw an error. Without a parent, the value is `undefined`.
5. A host that left the page does not search. The value of its parent stops only at the end of the batch, so all cleanups in the batch can use it.
6. The same token two times on one element is an error.

**Limits:**

- Outside a scope, nothing stops the two functions. A `readFromParent()` there keeps its host in memory.
- Only a component tells the queue about a move. If other code moves a plain element, `readFromParent()` for that element searches in the next batch, which can come much later.
- Each batch of the queue searches one time for each `readFromParent()` on the page.
- Two copies of the library on one page do not share values.

### Lists

`each()` in `src/each.ts` keeps the rows of a list equal to an array. The server writes the rows and one `<template>` with the markup of a row. A list without a `<template>` is an error.

```html
<ul class="tasks">
  <template><li><span class="name"></span></li></template>
  <li data-key="drill"><span class="name">Drill</span></li>
</ul>
```

```ts
each(get('.tasks'), () => tasks.value, (task) => task.id, ({ get }, task) => {
  bindText(get('.name'), () => task.value.name);
});
```

1. `each()` is one effect that reads the items. It runs again when they change.
2. The key connects an item with a row. Two items with the same key are an error, because `each()` cannot know which row is which.
3. Each row from the server needs a `data-key` with its key. `each()` adds it to new rows. It removes the rows whose key is not in the items. This comes first, so the other rows do not move without a reason. It does not read the key of a row that started already, because this is slow in a long list.
4. For each item, it uses the row with the same key. If there is none, it copies the template. It also uses the rows from the server, so the first run writes nothing when they are correct.
5. A row has a signal with its item. A change of the item goes into this signal, and the bindings write only the parts that differ. The setup does not run again.
6. A row has its own scope. It stops when the row goes away, and when the component goes away.
7. The setup of a row gets the same context as a component, but `host` is the row. `get('.name')` thus finds the element in this row only.
8. The setup runs without a current reader. A signal that it reads outside a binding does not start the list again.
9. If the setup of a row throws an error, the error goes to `reportError()` and the other rows continue. The row stays on the page as it is.
10. If a cleanup of a row throws an error, the error goes to `reportError()` and the list completes its change.
11. If `reportError()` throws an error, as in some tests, the list still completes its change. The caller then gets the first error. In the first run of `each()`, the setup of the component then fails, so all rows stop.

A row can contain a list with its own `<template>`.

A row that moves keeps the keyboard focus, because `each()` uses the browser function `moveBefore()`.

**Limits:**

- The rows come directly after the `<template>`. Put it first in the list.
- Some browsers do not have `moveBefore()`, for example Safari 26. There, a row that moves loses the focus.
- When one row moves up, or moves down two or more places, the others stay in their place. When it moves down one place, the row after it moves up instead.
- When two or more rows move down in one change, `each()` can move the rows after them instead.

## Speed

`pnpm bench signals` measures the signals in Node and compares them with Preact Signals, alien-signals and Solid. It checks that all of them calculate the same results. The times are different on each computer, so compare the columns. Swarupa loses some cases. No check uses these times.

`pnpm bench enhancers` measures components and lists in Chrome, and compares them with plain JavaScript. [The method](../../benchmarks/enhancers/README.md) says what each case measures. Plain JavaScript is faster in most cases.
