/** The rules for the CSS of the design. The variables are in `docs/design/tokens.css`. */

const COLOR_TOKEN = /--color-([a-z-]+):\s*light-dark\(\s*(#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\s*\)/g;
const COMMENT = /\/\*[\s\S]*?\*\//g;
const DECLARATION = /(?<=[{;])\s*([a-z-]+)\s*:\s*([^;{}]+)(?=[;}])/g;
const DISTANCE = /^(?:margin|padding|gap|row-gap|column-gap)(?:-|$)/;
const COLORED =
  /^(?:color|fill|stroke|background|box-shadow|text-shadow|outline|border(?:-(?:top|right|bottom|left|block|inline))?|.+-color)$/;
const FONT = /^font(?:-family)?$/;
const VARIABLE = /var\(--[a-z0-9-]+\)/g;
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color|color-mix)a?\(/i;
const NUMBER_WITH_UNIT = /\d(?:[a-z]+|%)/i;
const NUMBERS_WITH_UNITS = /[\d.]+(?:[a-z]+|%)/gi;
const WORD = /[a-z][a-z-]*/gi;

/** The words that a property with a color can have, and that are not a color. */
const NEUTRAL_WORDS = new Set([
  'currentcolor',
  'dashed',
  'dotted',
  'inherit',
  'inset',
  'none',
  'solid',
  'transparent',
]);

export interface Color {
  light: string;
  dark: string;
}

/** The colors in `css` by name, without `--color-`. */
export function readColors(css: string): Map<string, Color> {
  return new Map(
    [...css.matchAll(COLOR_TOKEN)].map(([, name = '', light = '', dark = '']) => [
      name,
      { light, dark },
    ]),
  );
}

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast of two colors, as WCAG 2.2 defines it: from 1 to 21. */
export function contrast(first: string, second: string): number {
  const [dark = 0, light = 0] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

function hasOwnValue(property: string, value: string): boolean {
  const rest = value.replace(VARIABLE, '');
  const words = rest.replace(NUMBERS_WITH_UNITS, '').match(WORD) ?? [];
  return (
    COLOR.test(rest) ||
    (COLORED.test(property) && words.some((word) => !NEUTRAL_WORDS.has(word.toLowerCase()))) ||
    (FONT.test(property) && words.some((word) => word !== 'inherit')) ||
    (DISTANCE.test(property) && NUMBER_WITH_UNIT.test(rest))
  );
}

/** The declarations in `css` that have their own color, font name or distance, not a variable. */
export function findOwnValues(css: string): string[] {
  return [...css.replace(COMMENT, '').matchAll(DECLARATION)]
    .filter(([, property = '', value = '']) => hasOwnValue(property, value))
    .map(([, property, value = '']) => `${property}: ${value.trim()}`);
}
