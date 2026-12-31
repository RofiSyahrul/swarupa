# Swarupa

The words of the library, its documentation and its benchmarks. Use them in code, issues and docs.

## Components

**Component**:
A custom element that `define()` registers. Its HTML comes from the server.
_Avoid_: Widget, island

**Host**:
The element of a component. In a row, the element of that row.
_Avoid_: Root

**Form field**:
A component whose value the form sends. It uses the option `formAssociated`. An input in a component is not one.
_Avoid_: Form-associated custom element, custom input

**Setup**:
The function that adds behavior to a host. It runs when the component comes on the page.
_Avoid_: Constructor, mount function, initializer

**Setup context**:
The object that a setup gets: its host, and the functions that find elements in it.
_Avoid_: Context alone (it has other meanings in other frameworks)

**Scope**:
The lifetime of a piece of work. When the scope goes away, its cleanups run.
_Avoid_: Context

**Owner**:
An object that can have cleanups: a scope, an effect or a computed value.

**Cleanup**:
A function that undoes work, or an object whose `dispose()` does it. `onCleanup()` takes only a function.
_Avoid_: Destructor, teardown

**Queue**:
The list of components that must start or stop in the next microtask. While the browser loads the HTML, they stay in it.
_Avoid_: Scheduler

**Batch**:
The components or effects that run together in one microtask.

**Flush**:
To run all waiting setups, cleanups and effects now.
_Avoid_: Tick, settle

**Mount**:
To put HTML on the page in a test, and start its components. `mount()` in `swarupa-testing` does this.
_Avoid_: Render

## Shared values

**Shared value**:
A value that a component gives to the components inside it.
_Avoid_: Context, dependency

**Token**:
The symbol that names a shared value. A parent and a child use the same one.
_Avoid_: Key (a key is for a row)

## Signals

**Signal**:
A value that remembers its readers.
_Avoid_: Store, observable, atom, state

**Read-only signal**:
A signal that code can read but not write. A computed value is one.

**Saved signal**:
A signal that the browser saves. `savedSignal()` makes it.
_Avoid_: Persistent signal, stored signal

**Computed value**:
A read-only value that comes from other sources.
_Avoid_: Derived, memo

**Effect**:
A function that runs again when a source that it read changes.
_Avoid_: Watcher, reaction

**Source**:
A value that code can follow: a signal or a computed value.
_Avoid_: Dependency

**Reader**:
Code that follows sources: an effect or a computed value.
_Avoid_: Subscriber, observer

**Link**:
The connection between one source and one reader.

## Page

**Binding**:
A connection that keeps one part of the page equal to signals.
_Avoid_: Directive

**Two-way binding**:
A binding that also writes the input of the user into the signal. `bindInput()` makes it for one input, and `bindGroup()` for a group.

**Group**:
The radio buttons or the checkboxes of a `<fieldset>`, or the options of a `<select multiple>`. One signal has their value.

**Row**:
One element of a list that `each()` keeps.
_Avoid_: Item (an item is the data of a row)

**Key**:
The text that connects an item with its row. For a saved signal, the name of its value in the storage.

## Project

**Example**:
A small folder in `examples/` that a documentation page runs and shows. If it needs the full window, it runs on its own page. A test runs it too.
_Avoid_: Snippet

**Demo**:
A larger page that shows many parts of the library together.

**HTML enhancer**:
A library that adds behavior to HTML from the server. Swarupa is one.

**Signal engine**:
A library, or a part of one, that has signals only.

**Spec**:
The record of the decisions of one issue.
_Avoid_: Brief, PRD
