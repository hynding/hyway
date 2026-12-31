import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import { findLookColour } from "../look/findLookColour.js";

const NO_NAMES = { colours: [] };
/** A colour the page fills in, or one said as a hue with how strong and how light it is. */
const OPEN_COLOUR = /^(?:\{[^{}]+\}|hsl\([^()]+\))$/;
const RUN = /^(downwards|sideways|slantwise|outwards|glossy) from (.+?)(?: through (.+))? to (.+)$/;
const STRIPES = /^striped (.+) and (.+) every ([\d.]+)$/;
/** Where a run of colours goes, in shares of the shape it fills. */
const RUNS: Readonly<Record<string, readonly [tag: string, ends: string]>> = {
  downwards: ["linearGradient", 'x1="0" y1="0" x2="0" y2="1"'],
  sideways: ["linearGradient", 'x1="0" y1="0" x2="1" y2="0"'],
  slantwise: ["linearGradient", 'x1="0" y1="0" x2="1" y2="1"'],
  outwards: ["radialGradient", 'cx="50%" cy="50%" r="50%"'],
  glossy: ["radialGradient", 'cx="38%" cy="32%" r="70%"'],
};

const findColour = (text: string): string | null =>
  OPEN_COLOUR.test(text) ? text : findLookColour(NO_NAMES, text);

/** All the colours, or null when one of the texts is none. */
const findColours = (texts: readonly string[]): string[] | null => {
  const colours = texts.map(findColour).filter((colour) => colour !== null);
  return colours.length === texts.length ? colours : null;
};

/** Colours that run into one another, spread evenly from the first to the last. */
const findRun = (text: string): ((id: string) => string) | null => {
  const [way = "", ...said] = getPlainCaptures(RUN, text) ?? [];
  const [tag, ends] = RUNS[way] ?? [];
  const colours = findColours(said.filter((colour) => colour !== ""));
  if (tag === undefined || ends === undefined || colours === null) return null;
  const stops = colours.map(
    (colour, index) =>
      `<stop offset="${String(index / (colours.length - 1))}" stop-color="${colour}"/>`,
  );
  return (id) => `<${tag} id="${id}" ${ends}>${stops.join("")}</${tag}>`;
};

/** Slanted stripes of two colours, each as wide as `every` says. */
const findStripes = (text: string): ((id: string) => string) | null => {
  const [one = "", other = "", width = ""] = getPlainCaptures(STRIPES, text) ?? [];
  const colours = findColours([one, other]);
  if (width === "" || colours === null) return null;
  const both = String(Number(width) * 2);
  const stripes = colours.map(
    (colour, index) =>
      `<rect x="${String(Number(width) * index)}" width="${width}" height="${both}" fill="${colour}"/>`,
  );
  const size = `width="${both}" height="${both}" patternUnits="userSpaceOnUse"`;
  return (id) =>
    `<pattern id="${id}" ${size} patternTransform="rotate(45)">${stripes.join("")}</pattern>`;
};

/** What the shapes of one picture are painted with, each paint that needs one with a definition. */
export class PicturePaints {
  /** The definitions, by what was said of the paint. */
  private readonly definitions = new Map<string, string>();

  /** What stands for a paint in an attribute; null for a text that is none. */
  findPaint(text: string): string | null {
    const colour = findColour(text);
    if (colour !== null) return colour;
    const paints = [...this.definitions.keys()];
    const known = paints.indexOf(text);
    const id = `paint-${String((known === -1 ? paints.length : known) + 1)}`;
    if (known === -1) {
      const getDefinition = findRun(text) ?? findStripes(text);
      if (getDefinition === null) return null;
      this.definitions.set(text, getDefinition(id));
    }
    return `url(#${id})`;
  }

  /** The definitions of the paints asked for so far, in the order they were first asked for. */
  getDefinitions(): string[] {
    return [...this.definitions.values()];
  }
}
