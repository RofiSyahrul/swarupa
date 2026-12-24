# Support Baseline Widely Available, without polyfills

The library works in each browser version that Baseline calls "Widely Available". The code targets ES2022. The library has no polyfills, because they cost size for all users.

A newer browser function is possible only if the library also works without it. `each()` uses `moveBefore()` in this way ([ADR 0005](0005-lists-use-server-rows.md)). CI tests Chromium, Firefox and WebKit.
