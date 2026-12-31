import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import type { PictureShape } from "./PictureShape.js";

const TURNED = /^turned (-?[\d.]+)(?: about (-?[\d.]+) (-?[\d.]+))?$/;
const SQUASHED = /^squashed to ([\d.]+)$/;
/** The shapes whose place is where they are moved to; the others have it in attributes. */
const MOVED: ReadonlySet<PictureShape["kind"]> = new Set(["path", "line", "together", "part"]);
const HALF = 0.5;

/** Where a shape turns about when it does not say: its middle, or its place for one that is moved. */
const getMiddle = ({ kind, measures }: PictureShape): string => {
  if (MOVED.has(kind)) return "";
  const { across = "0", down = "0", wide = "0", high = "0" } = measures;
  if (kind !== "box") return ` ${across} ${down}`;
  const [x, y] = [Number(across) + Number(wide) * HALF, Number(down) + Number(high) * HALF];
  return ` ${String(x)} ${String(y)}`;
};

const findStep = (shape: PictureShape, phrase: string): string | null => {
  const [angle = "", across = "", down = ""] = getPlainCaptures(TURNED, phrase) ?? [];
  if (angle !== "") {
    return `rotate(${angle}${across === "" ? getMiddle(shape) : ` ${across} ${down}`})`;
  }
  const [share = ""] = getPlainCaptures(SQUASHED, phrase) ?? [];
  return share === "" ? null : `scale(1 ${share})`;
};

/**
 * How a shape is moved, turned and squashed, as an attribute or "" for one that is not, and the
 * phrases that say nothing of that.
 */
export function getShapeTransform(shape: PictureShape): { attribute: string; rest: string[] } {
  const { kind, measures, says } = shape;
  const { across = "0", down = "0" } = measures;
  const isMoved = MOVED.has(kind) && (across !== "0" || down !== "0");
  const found = says.map((phrase) => ({ phrase, step: findStep(shape, phrase) }));
  const steps = [
    ...(isMoved ? [`translate(${across} ${down})`] : []),
    ...found.flatMap(({ step }) => (step === null ? [] : [step])),
  ];
  return {
    attribute: steps.length === 0 ? "" : `transform="${steps.join(" ")}"`,
    rest: found.filter(({ step }) => step === null).map(({ phrase }) => phrase),
  };
}
