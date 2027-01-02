---
order: 10
---

# How it works

This page explains the parts inside Swarupa. You do not need it to write a component. The page of each function has its most important limits.

## The full path of a click

1. The browser reads the HTML and the script. `define()` registers the component, and the browser tells each element that it is on the page.
2. The elements wait in a [queue](#components-and-the-queue). A [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide) starts them in the order of the page.
3. Each setup runs in a [scope](#scopes). `on()`, `bindText()` and the others put their cleanup in this scope.
4. The first run of a binding reads a signal. A [link](#links) then connects the signal with the binding.
5. A click changes the signal. The signal tells its readers, and they wait in a second list.
6. A microtask runs the readers whose signals are different. They write to the page, and then the browser paints.
7. The element leaves the page. Its scope runs the cleanups, and nothing stays behind.

## Scopes

A scope remembers how to undo work. [`scope.ts`](../../../packages/swarupa/src/scope.ts) has all the code.

An **owner** is an object that can have a list of cleanups: a scope, an effect or a computed value.

1. `createScope()` makes an owner. A component is an exception: its job in the queue is its scope. All scopes share the methods of one class, so a scope needs little memory. The browser can free the list together with the owner.
2. `scope.run(fn)` makes this owner the current one, then calls `fn`.
3. `onCleanup()` adds a function to the list of the current owner. It needs no argument, because JavaScript runs one function at a time. The first cleanup makes the list, so an owner without work has none. An effect, a computed value or a scope goes into the list itself, without a function.
4. `runWith()` keeps the previous owner in a local variable and puts it back in a `finally` block. Each call has its own variable. Scopes can thus run inside other scopes, and an error does not leave an incorrect owner behind.
5. `scope.dispose()` starts at the end of the list. It removes each cleanup and runs it. Later work can depend on earlier work, so it undoes the last work first.
6. `getAbortSignal()` makes an [`AbortController`](https://developer.mozilla.org/docs/Web/API/AbortController), and adds a cleanup that calls its `abort()`. Without a current owner, it throws an error.
7. If a cleanup throws an error, `undoWork()` gives the error to [`reportError()`](https://developer.mozilla.org/docs/Web/API/Window/reportError) and continues. If `reportError()` throws, the other cleanups still run. The caller then gets the first error.

## Components and the queue

[`define.ts`](../../../packages/swarupa/src/define.ts) connects a setup function to an element. [`queue.ts`](../../../packages/swarupa/src/queue.ts) decides when the setup runs.

1. The browser tells an element when it comes on the page and when it leaves. Each time, the element adds a job to one queue that all components share.
2. The first job in an empty queue starts a microtask. The other jobs join the same batch. While the browser loads the HTML, the microtask comes later, as the text below says.
3. The microtask starts after the current code, before the browser paints. It takes the list and empties the queue. A component that a setup adds thus goes into a new batch.
4. Elements that are not on the page now stop: their scope runs its cleanups.
5. The other elements go into document order, so a parent is before its children. Then each one starts: its setup runs in its scope.
6. Before each start, the queue checks again that the element is on the page. The setup of a parent can remove a child.

While the browser loads the HTML, a component can be on the page without its content. The components thus wait in the queue until [`document.readyState`](https://developer.mozilla.org/docs/Web/API/Document/readyState) is no longer `loading`. A script with `async`, or an [`import()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/import) in a classic script, can run this early. A normal [`<script type="module">`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/script/type) runs later, so its components do not wait.

**Limit:** if the user stops the loading, WebKit keeps the state `loading`, and the components do not start. After [`document.open()`](https://developer.mozilla.org/docs/Web/API/Document/open), components wait until `document.close()`.

The order is correct only in one batch. Two script files can make two batches, as the page of [`define()`](../api/setup/define.md#limits) says. [Shared values](#shared-values) work in each sequence.

## Flush

`flush()` in [`flush.ts`](../../../packages/swarupa/src/flush.ts) runs the two waiting lists now: first the components, then the effects. It repeats this until both are empty. While the browser loads the HTML, it runs only the effects, and the components [stay in the queue](#components-and-the-queue).

1. A call in a setup, an effect, a computed value or a cleanup is an error. The current work is not complete there, so `flush()` cannot do all the waiting work.
2. The error goes the same way as each other error in that code. The other components and effects continue.
3. [`scope.ts`](../../../packages/swarupa/src/scope.ts) remembers if such work runs. An event handler can thus call `flush()`, but not when an effect starts the event, for example with `element.focus()`.
4. The waiting work gets no owner from the caller, as in a microtask.

## Endless loops

An effect or a setup can start another batch: it changes a signal, or adds a component. If this never ends, the page does not respond. [`batches.ts`](../../../packages/swarupa/src/batches.ts) thus gives each batch a number: the number of the batch that started it, plus one. Components and effects count together. A batch that other code starts, such as an event handler, begins at 0. Many separate changes are thus not a loop.

1. After 100 batches in a row, the next change of a signal throws an error. The signal keeps its value, so no reader has an old one. The stack trace shows the line of the change.
2. A component that comes on the page after 101 batches does not start. It can start when it comes on the page again.
3. `reportError()` gets an error with the name of the first component that does not start. The others give no error, because an error handler of the page can add components too.
4. The second limit is higher, so a loop through a signal and a component gives the error at the change of the signal.
5. A loop can also go through other code that waits for a microtask, such as a [`MutationObserver`](https://developer.mozilla.org/docs/Web/API/MutationObserver). Between two batches, no batch waits then. A second count thus has a limit of 10,000 batches in one task. From 1,000 batches, it goes back to 0 in the next task, which an endless loop never reaches. The batches that `flush()` runs do not count.
6. An active component can always move or stop. Its cleanups run, but a change of a signal in a cleanup is also an error at the limit.

**Limit:** a setup that adds two copies of its own component still blocks the page. The number of components doubles in each batch, so the count never gets to 100. A loop through a function of a `MutationObserver` that calls `flush()` also blocks the page.

## Moved elements

A page navigation can remove an element and put it back. The browser reports this as two events, but the component must keep its state.

The queue does not look at the events. It looks at the position of the element when the microtask runs:

| In the microtask | Not active | Active |
|---|---|---|
| On the page | Run the setup | Keep the state. The element only moved. |
| Not on the page | Do nothing | Run the cleanups |

Each component has one job, which is also its scope. The queue is a `Set`. A moved element is thus in the queue one time.

If the element returns in a later task, its cleanups ran already. The setup then runs again.

## Setup errors

One broken component must not stop the others.

1. If a setup throws an error, the component gives the error to `reportError()`. The browser shows it in the console.
2. The scope runs the cleanups that the setup added before the error.
3. The HTML from the server stays on the page, and the queue continues with the next component.
4. The component counts as active. It thus does not try again when it only moves. It tries again when it leaves and returns in a later task.
5. If `reportError()` throws an error, as in some tests, all cleanups of the component still run. Then the batch stops. The other components go into the next one.

## Listeners

[`events.ts`](../../../packages/swarupa/src/events.ts) has the two functions.

1. `on()` adds a listener, and gives its removal to `onCleanup()`. The listener goes away with the component.
2. For a list of events, it adds the same listener to each one. It uses the same `options` to add and to remove. For a browser, a `capture` listener and a normal listener are different.
3. It also returns the removal function. Code outside a component has no scope, so it must call this function itself.
4. `delegate()` uses one `on()` listener for many children. It also works for children that come later.
5. [`closest()`](https://developer.mozilla.org/docs/Web/API/Element/closest) finds the nearest match, from the target of the event up through its parents. It does not stop at the root, so `delegate()` rejects a match that the root does not contain.

`readOnEvent()` in [`read-on-event.ts`](../../../packages/swarupa/src/read-on-event.ts) makes a signal from the first result of its function. An `on()` listener then writes each new result into the signal.

## Elements that come into view

`onVisible()` in [`visible.ts`](../../../packages/swarupa/src/visible.ts) uses one [`IntersectionObserver`](https://developer.mozilla.org/docs/Web/API/IntersectionObserver) for all calls with the same `margin`. An observer has only one margin. The browser reports all elements of one observer together, so a page can show them together too.

1. A [`WeakMap`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/WeakMap) keeps the functions for each element. The browser can free an element that is not in use.
2. When the element comes into view, its functions run one time. `readVisible()` uses the same code, but its function stays and writes the signal.
3. The browser gives a first answer only when an observation starts. Each call thus stops and starts the observation of its element. The functions that wait already get the same answer again.
4. A function that throws an error does not stop the others. The error goes to `reportError()`.
5. `fn` runs in the scope of the caller. `onCleanup()` in `fn` thus works.
6. When a scope goes away, only its functions go away. The observation stops when the element has no functions left.

## Signals and effects

A signal is a value that remembers its readers. An effect is a function that runs again when a signal changes. [`signals.ts`](../../../packages/swarupa/src/signals.ts) has all the code.

A **source** is a value that code can follow: a signal or a computed value. A **reader** follows sources: an effect or a computed value.

1. `effect(fn)` makes an object for the effect. Each run makes this object the current owner, calls `fn`, then puts the previous owner back. This is the same method as in a scope. A number, the mode, says that this owner follows what `fn` reads.
2. The getter of `.value` connects the source with the current owner in this mode. In another mode, it connects nothing.
3. The setter of `.value` stops if the value is the same ([`Object.is`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Object/is)). If not, it calls `notify()` of each reader. An effect then goes into one waiting list that all signals share. The list is a circle of the effects, so a batch makes no new array.
4. The first waiting effect starts a microtask. Many changes before the microtask thus start an effect only one time.
5. The microtask empties the waiting list, then checks each effect. An effect runs only if a source is different from what its last run read. A change that an effect makes goes into a new batch. An effect that still waits in this batch uses the change in this batch. If an error stops the batch, the other effects go into the next one.
6. An effect stops when its scope goes away. It leaves all its sources, so the browser can free it.
7. Each effect is an owner, and `fn` runs with it. The effect undoes this work before each run and when it stops. Use `onCleanup()` in an effect to undo the work of the last run. An effect in an effect stops in the same way.
8. If a run throws an error, the effect gives the error to `reportError()`. The caller and the other effects continue. The effect keeps the sources that it read before the error, so the next change starts it again.
9. A change by an effect can start another batch. The section [Endless loops](#endless-loops) has the limit.

## Shared methods

Signals, computed values and effects are classes in [`signals.ts`](../../../packages/swarupa/src/signals.ts). The classes are internal: `signal()`, `computed()` and `effect()` make the objects.

1. A function that returns an object with functions makes new functions for each object. All objects of a class share one set of methods. With 10,000 signals, this is the largest difference in speed.
2. Each class sets all its fields when it makes an object. The objects then have the same fields in the same sequence, and the browser can read them faster.
3. A run makes no new function. `runReader()` sets the current owner and the mode, calls `fn`, and puts the previous ones back.

## Saved signals

`savedSignal()` in [`saved-signal.ts`](../../../packages/swarupa/src/saved-signal.ts) returns an object with a getter and a setter around a normal signal.

1. The signal starts with the text of the storage. With `parse`, it starts with the result of `parse` for the JSON.
2. The setter makes the JSON first, then changes the signal, then writes the storage. An error of [`JSON.stringify()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) thus changes nothing. The setter ignores an error of the storage.
3. The browser sends the event [`storage`](https://developer.mozilla.org/docs/Web/API/Window/storage_event) to the other tabs, and not to the page that made the change. An `on()` listener then reads the storage again.
4. After the Back button, a browser can show the page as the user left it. Firefox and Safari then send no event `storage`. Thus the same listener also gets the event [`pageshow`](https://developer.mozilla.org/docs/Web/API/Window/pageshow_event).
5. The signal keeps the last text that it read. After a write, it reads the text again. The listener changes the signal only if the text in the storage is different. A value that the storage refused thus stays.

## Links

A link connects one source with one reader. It also keeps the value that the reader got.

1. Each link is in two linked lists: the sources of the reader, and the readers of the source. To remove a link, the code does not search a list. The list of the readers is a circle through the source, so its first and last link need no special code.
2. The list of sources has the sequence of the reads. In a run, a cursor goes through this list.
3. At each read, the run looks at the link after the cursor. If the link has the correct source, the run uses it again. Most runs read the same sources in the same sequence, so they make no new links.
4. If there is no such link, the run adds a new one at the cursor. A repeated read usually adds none.
5. After the run, the reader removes all links after the cursor, if there are any. It thus follows only the sources that its last run read.
6. `fn` can change a source that it read already. The effect then runs again, because a part of the run used the old value. If it read only a computed value of this source and the result stays the same, it does not always run again.

The check before a run uses the same list. `hasChanged()` compares each source with the value in its link, in the sequence of the reads. It stops at the first difference. A later source can depend on an earlier one, for example in `if (user.value) show(user.value.name)`.

If the last run read only signals, the reader also keeps the link of the first signal that changed. `hasChanged()` compares this link first. If its value is different, a reader of 1,000 signals needs only one comparison. After a run that read a computed value, only the sequence counts. A computed value can stop the reader, or give a signal its old value again.

A signal can change and get its old value again before the microtask. Its effects then do not run.

## Computed values

`computed()` in [`signals.ts`](../../../packages/swarupa/src/signals.ts) makes a value that comes from other sources. It is a reader and also a source.

1. A change does not calculate. It only marks the result as `stale` and tells the readers. The message goes down the full chain before an effect runs, so an effect never gets an old result.
2. A read of a stale value does the same check as an effect. After the first calculation, it calls `fn` only if one of its sources is different, or if `fn` changed a source itself. The other reads get the kept result.
3. If the new result is the same as the old one, the readers see no difference and do not run.
4. A computed value tells its readers one time, until code reads it again. In a **diamond**, two or more paths lead to the same computed value. Without this rule, the work multiplies at each level.
5. If `fn` throws an error, the reader gets the error. The computed value keeps the error in the same way as a result, until a source changes. Each new error is a different result. A computed value that reads itself is also an error.
6. A computed value is an owner, as an effect is. `onCleanup()` in `fn` runs before the next calculation, and when the computed value stops.
7. When the scope around it goes away, a computed value leaves its sources. A signal that lives longer thus does not keep the component in memory. After that, no signal tells it about a change, so it calculates at each read.

If two or more effects follow a computed value, a change does not put all of them into the waiting list. It puts one job there:

1. The job checks the effects in their sequence, until one of them asks for the new result. If no effect needs the value anymore, it does not calculate.
2. If the result is the same, the job ends. The time thus does not grow with the number of effects.
3. If the result is different, the job checks the other effects too.

Only the effects after the last computed value in the list of readers wait in this way. The effects before it go into the waiting list, also after that computed value stops. An outer effect thus usually runs before the effects in it.

## Bindings and properties

A binding connects one part of the page to signals. [`bindings.ts`](../../../packages/swarupa/src/bindings.ts) has `bindText()`, `bindAttr()`, `bindStyle()` and `bindClass()`.

1. Each binding is one effect. It thus follows the signals that `fn` reads, and stops with the component.
2. `bindText()` and `bindAttr()` compare the result with the page first. They write only a different value. `bindStyle()` compares with its last value, because a browser can round a number. Its first run can thus write a value from the server again.
3. `bindText()` throws an error if the element has child elements when it starts. New text deletes child elements. The selector is probably incorrect.
4. A binding is a separate export, not a part of the setup context. The bundler removes the bindings that a page does not use.

`exposeProp()` in [`expose-prop.ts`](../../../packages/swarupa/src/expose-prop.ts) lets other code change a component: `element.value = 67`.

1. It makes a signal, then defines a getter and a setter on the element. They read and write the signal.
2. The setup waits for a microtask, so a parent can set the property before it exists. `exposeProp()` finds this value and keeps it.
3. The component can leave the page and return. The new setup gets the same signal from a `WeakMap`. It thus has the last value, and an effect of other code still follows the property.

## Attributes

`readAttr()` in [`read-attr.ts`](../../../packages/swarupa/src/read-attr.ts) makes a signal that follows an attribute, on each element. `bindAttr()` is for the other direction: it writes an attribute.

1. A `MutationObserver` reads the attribute again after each change. Each call has its own observer, because an observer cannot stop for only one element.
2. The observer watches all attributes. HTML ignores the case of a name such as `tabIndex`, but the filter of the observer does not.
3. The function returns an object that has only a getter, so code cannot write it.
4. When the scope goes away, the observer stops and the signal keeps its last value. A new setup makes a new signal.

## Form inputs

`bindInput()` in [`bind-input.ts`](../../../packages/swarupa/src/bind-input.ts) connects a property of an input, a textarea or a select with a signal.

1. The signal wins at the start. The guide [Forms](../guide/forms.md) thus starts it from the input.
2. The `input` event writes the property into the signal. An effect writes a change of the signal into the property.
3. The signal can be an object with a `value` getter and setter. If the setter changes the value, the input shows the result at the `change` event. The cursor thus stays while the user types.
4. A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) changes the input after its event. `bindInput()` reads the input in the next task. If code changed the signal after the event, the signal wins. `bindInput()` listens on the root of the input, because a component can move to another form.
5. A `MutationObserver` follows the child elements, such as the options of a select. `bindInput()` thus works before or after `each()` makes them. If the option of the signal goes away, the select has no selection. Each input has an observer, because a check of the element costs more bytes.

`bindGroup()` in [`bind-group.ts`](../../../packages/swarupa/src/bind-group.ts) uses the same code. It gives this code an object with a `value` getter and setter: the getter reads all inputs of the group, and the setter writes them.

## Shared values

`shareWithChildren()` and `readFromParent()` in [`shared-values.ts`](../../../packages/swarupa/src/shared-values.ts) give a value to the components inside a host, without a property on each one. The two components use the same token.

1. `shareWithChildren()` keeps a computed value for the element and the token in a `WeakMap`. The children thus follow the signals that `fn` reads.
2. `readFromParent()` goes up from the parent element of `host`, and stops at the first element with a value for the token. A component can thus read the value of its parent and share a different one.
3. A child can start before its parent, or move to another one. `readFromParent()` thus keeps the nearest parent in a signal, and searches again at the end of each batch of the queue. `shareWithChildren()` starts a batch when it begins and when it stops. Each batch thus searches one time for each `readFromParent()` on the page.
4. The search is one pass after all setups. An effect thus never gets the value of a parent whose setup threw an error. Without a parent, the value is `undefined`.
5. A host that left the page does not search. The value of its parent stops only at the end of the batch, so all cleanups in the batch can use it.

## Lists

`each()` in [`each.ts`](../../../packages/swarupa/src/each.ts) keeps the rows of a list equal to an array. The server writes the rows and one [`<template>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template) with the markup of a row. A list without a `<template>` is an error.

1. `each()` is one effect that reads the items. It runs again when they change.
2. The key connects an item with a row. Two items with the same key are an error, because `each()` cannot know which row is which.
3. Each row from the server needs a `data-key` with its key. `each()` adds it to new rows. It removes the rows whose key is not in the items. This comes first, so the other rows do not move without a reason. It does not read the key of a row that started already, because this is slow in a long list.
4. For each item, it uses the row with the same key. If there is none, it copies the template. It also uses the rows from the server, so the first run writes nothing when they are correct.
5. A row has a signal with its item. A change of the item goes into this signal, and the bindings write only the parts that differ. The setup does not run again.
6. A row has its own scope. It stops when the row goes away, and when the component goes away.
7. The setup of a row gets the same setup context as a component, but `host` is the row. `get('.name')` thus finds the element in this row only.
8. The setup runs in a mode that follows nothing. A signal that it reads outside a binding does not start the list again.
9. If the setup of a row throws an error, the error goes to `reportError()` and the other rows continue. The row stays on the page as it is.
10. If a cleanup of a row throws an error, the error goes to `reportError()` and the list completes its change.
11. If `reportError()` throws an error, as in some tests, the list still completes its change. The caller then gets the first error. In the first run of `each()`, the setup of the component then fails, so all rows stop.

A row can contain a list with its own `<template>`.

A row that moves keeps the keyboard focus if the browser has the function [`moveBefore()`](https://developer.mozilla.org/docs/Web/API/Element/moveBefore).

## Speed

[The benchmarks](benchmarks.md) compare Swarupa with other libraries and with plain JavaScript. Plain JavaScript is faster in most cases, and Swarupa also loses some cases against other libraries.
