/** Draw the social image of a page. The text becomes outlines, so the computer needs no fonts. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { create, type Font } from 'fontkit';
import sharp from 'sharp';
import type { PageInfo } from '../page-shell/page-shell.ts';

const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 80;
const TEXT_WIDTH = WIDTH - 2 * MARGIN;

interface TextStyle {
  font: Font;
  size: number;
  color: string;
  maxLines: number;
}

function openFont(path: string, weight: number): Font {
  const font = create(readFileSync(path));
  if ('fonts' in font) throw new Error(`${path} has more than one font`);
  return font.getVariation({ wght: weight });
}

const widthOf = (text: string, { font, size }: TextStyle) =>
  (font.layout(text).advanceWidth * size) / font.unitsPerEm;

/** The lines of `text` that fit. If there are more, the last line ends with "…". */
function linesOf(text: string, style: TextStyle): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && widthOf(longer, style) > TEXT_WIDTH) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  lines.push(line);
  if (lines.length <= style.maxLines) return lines;
  let last = lines[style.maxLines - 1] ?? '';
  while (last.includes(' ') && widthOf(`${last} …`, style) > TEXT_WIDTH) {
    last = last.slice(0, last.lastIndexOf(' '));
  }
  return [...lines.slice(0, style.maxLines - 1), `${last} …`];
}

function drawLine(text: string, y: number, { font, size, color }: TextStyle): string {
  const scale = size / font.unitsPerEm;
  let x = 0;
  const { glyphs, positions } = font.layout(text);
  const letters = glyphs.map((glyph, index) => {
    const start = x;
    x += positions[index]?.xAdvance ?? 0;
    return `<path transform="translate(${start} 0)" d="${glyph.path.toSVG()}"/>`;
  });
  return `<g fill="${color}" transform="translate(${MARGIN} ${y}) scale(${scale} ${-scale})">${letters.join('')}</g>`;
}

/** Reads the fonts, the colors and the logo from the folder of the repo, and returns the function that draws an image. */
export function createSocialImages(root: string) {
  const tokens = readFileSync(join(root, 'design/tokens.css'), 'utf8');
  const logo = readFileSync(join(root, 'docs/brand/logo.svg'), 'utf8');
  const colorOf = (name: string) => {
    const color = new RegExp(`--color-${name}: light-dark\\((#[0-9a-f]{6})`).exec(tokens)?.[1];
    if (!color) throw new Error(`tokens.css has no color "${name}"`);
    return color;
  };
  const title: TextStyle = {
    font: openFont(join(root, 'design/fonts/red-hat-display.woff2'), 700),
    size: 88,
    color: colorOf('ink'),
    maxLines: 2,
  };
  const description: TextStyle = {
    font: openFont(join(root, 'design/fonts/red-hat-text.woff2'), 400),
    size: 36,
    color: colorOf('muted'),
    maxLines: 3,
  };
  const mark = logo.replace('<svg ', `<svg x="${MARGIN - 3}" y="70" width="318" height="64" `);

  return (page: Omit<PageInfo, 'path'>): Promise<Buffer> => {
    const titleLines = linesOf(page.headline ?? page.title, title);
    const descriptionLines = linesOf(page.description, description);
    // The text stands on the lower margin, and grows up.
    const descriptionTop = HEIGHT - MARGIN - (descriptionLines.length - 1) * 50;
    const titleTop = descriptionTop - 72 - (titleLines.length - 1) * 94;
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">`,
      `<rect width="100%" height="100%" fill="${colorOf('paper')}"/>`,
      mark,
      ...titleLines.map((line, index) => drawLine(line, titleTop + index * 94, title)),
      ...descriptionLines.map((line, index) =>
        drawLine(line, descriptionTop + index * 50, description),
      ),
      '</svg>',
    ].join('');
    return sharp(Buffer.from(svg)).png().toBuffer();
  };
}
