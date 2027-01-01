import type { FunctionGroup } from '#lib/functions.ts';
import { TAGLINE } from '#lib/tagline.ts';

export const LANDING = {
  title: `Swarupa: ${TAGLINE.charAt(0).toLowerCase()}${TAGLINE.slice(1, -1)}`,
  description:
    'Your server renders the page. Swarupa adds only the behavior, in under 5 KB, everything included.',
  path: '/',
  headline: 'The HTML keeps its form.',
};

export const FUNCTIONS: FunctionGroup[] = [
  { names: ['define()'], text: 'Register a component and its setup' },
  {
    names: ['get()', 'query()', 'queryAll()'],
    text: 'Find elements. The setup gets these functions.',
    // They are parts of the setup context, and not exports, so they have no API page.
    path: '/guide/elements',
  },
  { names: ['on()', 'delegate()'], text: 'Listen to events' },
  { names: ['signal()', 'computed()', 'effect()'], text: 'Keep values, and follow them' },
  { names: ['bindText()', 'bindAttr()', 'bindStyle()'], text: 'Keep the page equal to signals' },
  { names: ['each()'], text: 'Keep the rows of a list equal to an array' },
  {
    names: ['readOnEvent()', 'readAttr()'],
    text: 'Follow a value of the browser with a signal',
  },
  { names: ['savedSignal()'], text: 'Keep a value for the next visit' },
  { names: ['getAbortSignal()'], text: 'Stop an old request' },
  { names: ['onVisible()', 'readVisible()'], text: 'Know when an element is in view' },
  { names: ['bindInput()', 'bindGroup()'], text: 'Connect form inputs with a signal' },
  {
    names: ['shareWithChildren()', 'readFromParent()'],
    text: 'Share a value with nested components',
  },
];
