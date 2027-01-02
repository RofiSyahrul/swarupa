# Lists use the rows and the template of the server

`each()` keeps the rows of a list equal to an array. The server writes the rows and one `<template>` in the list. `each()` connects the rows from the server by their `data-key`, and copies the template for new rows. The markup of a row thus has one source, and the first run writes nothing when the rows are correct.

A row that moves keeps its element. `each()` moves it with `moveBefore()`, which keeps the focus. A browser without `moveBefore()` moves the row too, but the row loses the focus. We accept this: a second `focus()` starts more events.

There is one exception. If `moveBefore()` itself loses the focus, `each()` gives it back with `focus()`. Firefox has this defect for a `<textarea>`. This starts more events only in a browser with the defect.
