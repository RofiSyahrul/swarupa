/** The rules for the CSS of the design. The variables are in `docs/design/tokens.css`. */

const COLOR_TOKEN = /--color-([a-z-]+):\s*light-dark\(\s*(#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\s*\)/g;
const COMMENT = /\/\*[\s\S]*?\*\//g;
const DECLARATION = /(?<=[{;])\s*([a-z-]+)\s*:\s*([^;{}]+)(?=[;}])/g;
const DISTANCE = /^(?:margin|padding|gap|row-gap|column-gap)(?:-|$)/;
const VARIABLE = /var\(--[a-z0-9-]+\)/g;
const LENGTH = /\d(?:px|r?em|ch|v[wh]|%)/;
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color)a?\(/i;
const FONT_FAMILY = /^font(?:-family)?$/;
const QUOTED = /["']/;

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

/** The declarations in `css` that have their own color, font name or distance, not a variable. */
export function findOwnValues(css: string): string[] {
  return [...css.replace(COMMENT, '').matchAll(DECLARATION)]
    .filter(([, property = '', value = '']) => {
      const rest = value.replace(VARIABLE, '');
      return (
        COLOR.test(rest) ||
        (FONT_FAMILY.test(property) && QUOTED.test(rest)) ||
        (DISTANCE.test(property) && LENGTH.test(rest))
      );
    })
    .map(([, property, value = '']) => `${property}: ${value.trim()}`);
}
