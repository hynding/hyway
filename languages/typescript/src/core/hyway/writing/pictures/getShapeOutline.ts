import { getPictureRefusal } from "./getPictureRefusal.js";
import type { PictureShape } from "./PictureShape.js";

type Kind = PictureShape["kind"];
type Measures = PictureShape["measures"];

const HALF = 0.5;

const getHalf = (number: string): string => String(Number(number) * HALF);

/** The tag of each kind of shape an SVG has one for. */
const TAGS: Readonly<Partial<Record<Kind, string>>> = {
  box: "rect",
  circle: "circle",
  oval: "ellipse",
  line: "polyline",
  path: "path",
  text: "text",
  together: "g",
};
/** What a shape of each kind has to say, and what it may say besides its place and `thick`. */
const NEEDED: Readonly<Partial<Record<Kind, readonly string[]>>> = {
  box: ["wide", "high"],
  circle: ["round"],
  oval: ["wide", "high"],
  text: ["tall"],
};
const ALLOWED: Readonly<Partial<Record<Kind, readonly string[]>>> = { box: ["round"] };
const ANYWHERE = ["across", "down", "thick"];

const TEXT_STYLE =
  'font-family="Helvetica, Arial, sans-serif" text-anchor="middle" dominant-baseline="central" paint-order="stroke"';

const getBox = ({
  across = "0",
  down = "0",
  wide = "",
  high = "",
  round = "",
}: Measures): string[] => [
  ...(across === "0" ? [] : [`x="${across}"`]),
  ...(down === "0" ? [] : [`y="${down}"`]),
  `width="${wide}" height="${high}"`,
  // Lines join in a point at a box's square corners, and nowhere else.
  round === "" ? 'stroke-linejoin="miter"' : `rx="${round}"`,
];

const getMiddle = ({ across = "0", down = "0" }: Measures): string => `cx="${across}" cy="${down}"`;

/** What gives the outline of each kind of shape that has one of its own. */
const OUTLINES: Readonly<Partial<Record<Kind, (shape: PictureShape) => string[]>>> = {
  box: ({ measures }) => getBox(measures),
  circle: ({ measures }) => [getMiddle(measures), `r="${measures.round ?? ""}"`],
  oval: ({ measures: { wide = "", high = "", ...place } }) => [
    getMiddle(place),
    `rx="${getHalf(wide)}" ry="${getHalf(high)}"`,
  ],
  line: ({ subject }) => [`points="${subject.replaceAll(" to ", ", ")}"`],
  path: ({ subject }) => [`d="${subject}"`],
  text: ({ measures: { across = "0", down = "0", tall = "" } }) => [
    `x="${across}" y="${down}"`,
    TEXT_STYLE,
    `font-size="${tall}"`,
  ],
};

/**
 * The tag of a shape and the attributes that give its outline. Throws a RangeError for a shape
 * that does not say how large it is, or says what its kind does not have.
 */
export function getShapeOutline(shape: PictureShape): { tag: string; attributes: string[] } {
  const { kind, measures, line } = shape;
  const needed = NEEDED[kind] ?? [];
  const known = [...needed, ...(ALLOWED[kind] ?? []), ...ANYWHERE];
  const isWhole = needed.every((measure) => measures[measure] !== undefined);
  if (!isWhole || !Object.keys(measures).every((measure) => known.includes(measure))) {
    throw getPictureRefusal(line);
  }
  const { thick } = measures;
  return {
    tag: TAGS[kind] ?? "g",
    attributes: [
      ...(OUTLINES[kind]?.(shape) ?? []),
      ...(thick === undefined ? [] : [`stroke-width="${thick}"`]),
    ],
  };
}
