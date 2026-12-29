---
"swarupa": minor
---

The package has separate ES modules in place of one file. On a site with several pages, a bundler can thus give each page only the functions that it uses. A page without signals loads up to 2.6 KB less, with gzip. A page that uses most functions can load up to 1.2 KB more, and some more files. `import { … } from 'swarupa'` and the file for a CDN stay the same. [Getting started](https://swarupa.sr0f.workers.dev/start/getting-started#a-site-with-several-pages) shows how to put the modules together in one file.
