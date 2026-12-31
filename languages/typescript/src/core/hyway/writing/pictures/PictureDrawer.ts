import type { HywayArtwork } from "../../HywayArtwork.js";
import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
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
  /** The parts being drawn, each in the one before it. */
  private readonly openParts = new Set<string>();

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
    const repeat = shape.says.map((phrase) => getPlainCaptures(TIMES, phrase));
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
  private getHeld(shape: PictureShape, inner: readonly PictureLine[]): string[] | null {
    if (shape.kind === "together") return this.getElements(inner);
    if (inner.length > 0) throw getPictureRefusal(shape.line);
    return shape.kind === "part" ? this.getPart(shape) : null;
  }

  /** The elements of another picture of the file. Throws a RangeError for one drawn in itself. */
  private getPart({ subject: name, line }: PictureShape): string[] {
    if (this.openParts.has(name)) throw getPictureRefusal(line);
    const lines = this.parts.get(name) ?? [];
    // A picture drawn in another one leaves its size behind.
    const own = lines.filter((text, index) => index > 0 || !PICTURE_SIZE.test(text));
    this.openParts.add(name);
    const elements = this.getElements(getPictureLines(own, {}));
    this.openParts.delete(name);
    return elements;
  }
}
