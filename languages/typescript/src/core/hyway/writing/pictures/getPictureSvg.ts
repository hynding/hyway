import type { HywayArtwork } from "../../HywayArtwork.js";
import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import { getPictureLines } from "./getPictureLines.js";
import { getPictureRefusal } from "./getPictureRefusal.js";
import { PICTURE_SIZE } from "./PICTURE_SIZE.js";
import { PictureDrawer } from "./PictureDrawer.js";
import type { PictureLine } from "./PictureLine.js";
import { PicturePaints } from "./PicturePaints.js";

const FRAME = "frame";
const INDENT = "  ";
/** Shapes are only filled and lined where they say so, and their lines end round. */
const ROOT_STYLE = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
/** Sums of the numbers in a picture are kept to thousandths. */
const THOUSAND = 1000;

const getRounded = (number: number): string => String(Math.round(number * THOUSAND) / THOUSAND);

const getViewBox = ({ wide, high, around }: { wide: string; high: string; around: string }) => {
  if (around === "") return `0 0 ${wide} ${high}`;
  const room = Number(around);
  const [width, height] = [wide, high].map((side) => getRounded(Number(side) + 2 * room));
  return `-${around} -${around} ${width ?? ""} ${height ?? ""}`;
};

const getDefinitionLines = (paints: PicturePaints): string[] => {
  const definitions = paints.getDefinitions();
  if (definitions.length === 0) return [];
  return ["<defs>", ...definitions.map((line) => INDENT + line), "</defs>"].map(
    (line) => INDENT + line,
  );
};

/** Each frame's lines as a group of their own, one frame's width further than the last. */
const getFrameLines = (frames: readonly PictureLine[], wide: string): PictureLine[] =>
  frames.map(({ text, inner }, index) => {
    if (text !== FRAME) throw getPictureRefusal(text);
    return { text: `together at ${getRounded(Number(wide) * index)} across`, inner };
  });

/**
 * The SVG of a picture whose first line is its size, with `values` in its blanks. One of several
 * `frame` holds them side by side, and says how large it is, which a page reads their places from.
 * Throws a RangeError for whatever a line that draws it throws one for.
 */
export function getPictureSvg(
  artwork: HywayArtwork,
  lines: readonly string[],
  values: Readonly<Record<string, string>>,
): string {
  const [wide = "", high = "", around = ""] = getPlainCaptures(PICTURE_SIZE, lines[0] ?? "") ?? [];
  const drawn = getPictureLines(lines.slice(1), values);
  const isStrip = drawn[0]?.text === FRAME;
  const whole = isStrip ? getRounded(Number(wide) * drawn.length) : wide;
  const paints = new PicturePaints();
  const drawer = new PictureDrawer(artwork, paints);
  const elements = drawer.getElements(isStrip ? getFrameLines(drawn, wide) : drawn);
  const size = isStrip ? ` width="${whole}" height="${high}"` : "";
  const box = getViewBox({ wide: whole, high, around });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg"${size} viewBox="${box}" ${ROOT_STYLE}>`,
    ...getDefinitionLines(paints),
    ...elements.map((line) => INDENT + line),
    "</svg>",
    "",
  ].join("\n");
}
