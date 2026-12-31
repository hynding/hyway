import type { HywayDrawing } from "../HywayDrawing.js";
import type { HywayExpression } from "../HywayExpression.js";
import { findDrawingEnding } from "./findDrawingEnding.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParts } from "./getParts.js";
import { getTextParts } from "./getTextParts.js";

const DRAW = /^draw (.+?) at (.+)$/;
/** The endings that may follow a comma; the others stand on lines of their own. */
const SHORT_ENDING =
  /, (?=(?:centred|standing|sliding|popping in|dropping in|fading out|once)(?:,|$| as )|(?:turned to|scrolling by) )/g;
/** A place between cells and what the picture measures, all counted in cells. */
const PLACE = /^(.+?) across, (.+?) down(?:, (.+?) wide)?(?:, (.+?) high)?$/;
/** A cell and what the picture on it measures. */
const SIZED_CELL = /^(.+), ([^,]+) wide(?:, ([^,]+) high)?$/;
const POINT = "grid point";

type Placed = Pick<HywayDrawing, "at" | "wide" | "high" | "isBetween">;

const findSide = (text: string): HywayExpression | null =>
  text === "" ? null : getParsedExpression(text);

/** A picture on a cell, which may measure more or less than the cell. */
const getPlacedOnCell = (text: string): Placed => {
  const [cell = text, wide = "", high = ""] = getCaptures(SIZED_CELL, text) ?? [];
  const at = getParsedExpression(cell);
  return { at, wide: findSide(wide), high: findSide(high), isBetween: false };
};

const getPlaced = (text: string): Placed => {
  const between = getCaptures(PLACE, text);
  if (between === null) return getPlacedOnCell(text);
  const [across = "", down = "", wide = "", high = ""] = between;
  const pairs = [
    { name: "x", value: getParsedExpression(across) },
    { name: "y", value: getParsedExpression(down) },
  ];
  const at: HywayExpression = { kind: "make", type: POINT, pairs };
  return { at, wide: findSide(wide), high: findSide(high), isBetween: true };
};

/**
 * Reads `draw <picture> at <place>` with the endings after its commas, such as `sliding`; null for
 * any other sentence. The place is a grid point, or `<number> across, <number> down`, and either may
 * go on with how many cells `wide` and `high` the picture is.
 */
export function findParsedDrawing(text: string): HywayDrawing | null {
  const [name = "", rest = ""] = getCaptures(DRAW, text) ?? [];
  if (name === "") return null;
  const [place = "", ...endings] = getParts(rest, SHORT_ENDING);
  const drawing: HywayDrawing = {
    picture: getTextParts(name, getParsedExpression),
    ...getPlaced(place),
    turn: null,
    id: null,
    blanks: [],
    pressed: null,
    named: null,
    shaking: null,
    glowing: null,
    posed: null,
    scrolledBy: null,
    swiped: null,
    faded: null,
    motions: [],
    isCentred: false,
    isStanding: false,
    isPoppingIn: false,
    isDroppingIn: false,
    isFadingOut: false,
    isOnce: false,
  };
  return endings.reduce(
    (ended, ending) => ({ ...ended, ...findDrawingEnding(ending, ended) }),
    drawing,
  );
}
