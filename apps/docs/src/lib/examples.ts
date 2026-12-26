/** The tags at the start of the markup that load the CSS and the script. The site loads these files itself. */
const LOAD_TAGS = /^(?:<link [^>]*>\s*|<script [^>]*><\/script>\s*)+/;

/** The markup of the component in the `index.html` of an example. */
export const markupOf = (html: string) => html.replace(LOAD_TAGS, '');
