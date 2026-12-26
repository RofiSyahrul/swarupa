/** The colors of the code samples. Shiki finds the roles, and the page shell has the color of each one. */
import { transformerColorizedBrackets } from '@shikijs/colorized-brackets';
import type { ShikiTransformer, ThemeRegistration } from 'shiki';

/** The scopes of the TextMate grammars for each role. The longest scope wins. */
const ROLES = {
  variable: ['variable'],
  punctuation: ['punctuation', 'meta.brace', 'keyword.operator'],
  comment: ['comment', 'punctuation.definition.comment'],
  string: ['string', 'punctuation.definition.string', 'constant.character.escape'],
  number: ['constant.numeric', 'keyword.other.unit', 'constant.other.color'],
  keyword: [
    'keyword',
    'storage',
    'constant.language',
    'variable.language',
    'keyword.operator.new',
    'keyword.operator.expression',
    'entity.name.tag.css',
    'entity.name.tag.custom.css',
  ],
  tag: ['entity.name.tag', 'support.class.component'],
  function: ['entity.name.function', 'entity.name.command', 'support.function'],
  type: [
    'entity.name.type',
    'support.type.primitive',
    'support.class',
    'entity.other.inherited-class',
  ],
  parameter: ['variable.parameter'],
  property: [
    'variable.other.property',
    'variable.other.object.property',
    'variable.other.constant.property',
    'variable.object.property',
    'meta.object-literal.key',
    'support.type.property-name',
    'punctuation.support.type.property-name',
    'support.variable.property',
    'entity.other.attribute-name',
    'constant.other.option',
  ],
};

const NAME = 'swarupa';
const CLASS = 'code-';
const BRACKETS = ['first', 'second', 'third', 'error'].map((name) => `${CLASS}bracket-${name}`);

/** A bracket in the text of Astro markup, such as "1)", has none of these scopes. */
const BRACKET_SCOPES = ['source.ts', 'source.js', 'punctuation', 'meta.brace'];
const PAIRS = [
  { opener: '(', closer: ')', scopesAllowList: BRACKET_SCOPES },
  { opener: '[', closer: ']', scopesAllowList: BRACKET_SCOPES },
  { opener: '{', closer: '}', scopesAllowList: BRACKET_SCOPES },
  { opener: '<', closer: '>', scopesAllowList: ['punctuation.definition.typeparameters'] },
];

/** In place of a color, each rule has the class of its role. */
const theme: ThemeRegistration = {
  name: NAME,
  type: 'light',
  fg: '#000000',
  bg: '#ffffff',
  settings: Object.entries(ROLES).map(([role, scope]) => ({
    scope,
    settings: { foreground: `${CLASS}${role}` },
  })),
};

/** Without this, Shiki stops a line after 500 ms. A slow computer then gets other colors, or an error. */
const noTimeLimit: ShikiTransformer = {
  name: 'no-time-limit',
  preprocess(_code, options) {
    options.tokenizeTimeLimit = 0;
  },
};

/** The Content-Security-Policy permits no `style` attribute, so each color becomes a class. */
const colorsToClasses: ShikiTransformer = {
  name: 'colors-to-classes',
  tokens(lines) {
    for (const token of lines.flat()) {
      if (token.color?.startsWith(CLASS)) token.htmlAttrs = { class: token.color };
      token.htmlStyle = {};
    }
  },
  pre({ properties }) {
    delete properties.style;
    delete properties.class;
    // Each place that shows code decides if the keyboard reaches the code or the area around it.
    delete properties.tabindex;
  },
};

/** For the Markdown and for the component `<Code>` of Astro. */
export const CODE_STYLE = {
  theme,
  transformers: [
    noTimeLimit,
    transformerColorizedBrackets({ themes: { [NAME]: BRACKETS }, bracketPairs: PAIRS }),
    colorsToClasses,
  ],
};
