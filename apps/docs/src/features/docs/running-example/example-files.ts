/** The files of all examples by their path. Only the build of Astro can load them. */
export const EXAMPLE_FILES = import.meta.glob<string>('@examples/*/*.{html,ts,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
});
