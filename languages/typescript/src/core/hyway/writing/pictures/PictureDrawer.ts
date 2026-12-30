import type { HywayArtwork } from "../../HywayArtwork.js";
import { getCaptures } from "../../parsing/getCaptures.js";
import { getEscapedHtml } from "../page/getEscapedHtml.js";
import { findPaintAttributes } from "./findPaintAttributes.js";
import { getPictureLines } from "./getPictureLines.js";
import { getPictureRefusal } from "./getPictureRefusal.js";
import { getPictureShape } from "./getPictureShape.js";
import { getShapeOutline } from "./getShapeOutline.js";
import { getShapeTransform } from "./getShapeTransform.js";
import { PICTURE_SIZE } from "./PICTURE_SIZE.js";
import type { PictureLine } from "./PictureLine.js";
import type { PicturePaints } from "./PicturePaints.js";
import type { PictureShape } from "./PictureShape.js";

/** `5 times about 50 50`: the shape once more for each, spread evenly round a point. */
const TIMES = /^(\d+) times about (-?[\d.]+) (-?[\d.]+)$/;
const FULL_TURN = 360;
const INDENT = "  ";

const getIndented = (lines: readonly string[]): string[] => lines.map((line) => INDENT + line);

const getOpening = (tag: string, attributes: readonly string[]): string =>
  [`<${tag}`, ...attributes.filter((attribute) => attribute !== "")].join(" ");

/** Draws the lines of a file's pictures as the elements of an SVG, one to a line. */
export class PictureDrawer {
  private readonly names: Parameters<typeof getPictureShape>[1];
  private readonly parts: ReadonlyMap<string, readonly string[]>;
  private readonly paints: PicturePaints;

  constructor(artwork: HywayArtwork, paints: PicturePaints) {
    this.parts = new Map(artwork.pictures.map(({ name, lines }) => [name, lines]));
    this.names = { parts: new Set(this.parts.keys()), inks: artwork.inks };
    this.paints = paints;
  }

  /** Throws a RangeError for a line that is no shape, and for what it says that means nothing. */
  getElements(lines: readonly PictureLine[]): string[] {
    return lines.flatMap((line) => this.getRepeated(line));
  }

  private getRepeated({ text, inner }: PictureLine): string[] {
    const shape = getPictureShape(text, this.names);
    const repeat = shape.says.map((phrase) => getCaptures(TIMES, phrase));
    const [count = "", across = "", down = ""] = repeat.find((found) => found !== null) ?? [];
    const once = { ...shape, says: shape.says.filter((_, index) => repeat[index] === null) };
    const elements = this.getElement(once, inner);
    if (count === "") return elements;
    return Array.from({ length: Number(count) }).flatMap((_, index) => {
      if (index === 0) return elements;
      const angle = String((index * FULL_TURN) / Number(count));
      const turn = `transform="rotate(${angle} ${across} ${down})"`;
      return [getOpening("g", [turn]) + ">", ...getIndented(elements), "</g>"];
    });
  }

  private getElement(shape: PictureShape, inner: readonly PictureLine[]): string[] {
    const { tag, attributes } = getShapeOutline(shape);
    const { attribute, rest } = getShapeTransform(shape);
    const painted = rest.map((phrase) => {
      const found = findPaintAttributes(phrase, this.paints);
      if (found === null) throw getPictureRefusal(shape.line);
      return found;
    });
    const opening = getOpening(tag, [...attributes, ...painted, attribute]);
    if (shape.kind === "text") {
      return [`${opening}>${getEscapedHtml(shape.subject)}</${tag}>`];
    }
    const held = this.getHeld(shape, inner);
    if (held === null) return [`${opening}/>`];
    return [`${opening}>`, ...getIndented(held), `</${tag}>`];
  }

  /** What a shape holds others for: those under it, or a part's own; null for one that does not. */
  private getHeld({ kind, subject, line }: PictureShape, inner: readonly PictureLine[]) {
    if (kind === "together") return this.getElements(inner);
    if (inner.length > 0) throw getPictureRefusal(line);
    if (kind !== "part") return null;
    const lines = this.parts.get(subject) ?? [];
    // A picture drawn in another one leaves its size behind.
    const own = lines.filter((text, index) => index > 0 || !PICTURE_SIZE.test(text));
    return this.getElements(getPictureLines(own, {}));
  }
}
