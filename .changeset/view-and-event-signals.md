---
"swarupa": minor
---

A component can follow the view and the events of the browser with signals.

- `readOnEvent(target, type, fn, options)` makes a read-only signal that reads a value now, and again on each event. Examples are a media query, the scroll position and `navigator.onLine`.
- `readVisible(element, { margin })` makes a read-only signal that is `true` while an element is in view.
- `onVisible()` accepts `{ margin }`, which says how far an element must be in view. Without it, one visible pixel is sufficient, as before.
- `on()` and `delegate()` accept a list of event names.
- `delegate()` accepts options. With `{ capture: true }`, it also gets an event that does not bubble, such as `toggle`.
