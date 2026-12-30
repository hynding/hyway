import type { HywayDrawing } from "../HywayDrawing.js";
import type { HywayExpression } from "../HywayExpression.js";
import { findDrawingEnding } from "./findDrawingEnding.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getTextParts } from "./getTextParts.js";

const DRAW = /^draw (.+?) at (.+)$/;
/** The endings that may follow a comma; the others stand on lines of their own. */
const SHORT_ENDING =
  /, (?=(?:centred|standing|sliding|popping in|dropping in|fading out)(?:,|$| as )|(?:turned to|scrolling by) )/;
/** A place between cells and what the picture measures, all counted in cells. */
const PLACE = /^(.+?) across, (.+?) down(?:, (.+?) wide)?(?:, (.+?) high)?$/;
const POINT = "grid point";

type Placed = Pick<HywayDrawing, "at" | "wide" | "high">;

const findSide = (text: string): HywayExpression | null =>
  text === "" ? null : getParsedExpression(text);

const getPlaced = (text: string): Placed => {
  const [across = "", down = "", wide = "", high = ""] = getCaptures(PLACE, text) ?? [];
  if (across === "") return { at: getParsedExpression(text), wide: null, high: null };
  const pairs = [
    { name: "x", value: getParsedExpression(across) },
    { name: "y", value: getParsedExpression(down) },
  ];
  return { at: { kind: "make", type: POINT, pairs }, wide: findSide(wide), high: findSide(high) };
};

/**
 * Reads `draw <picture> at <place>` with the endings after its commas, such as `sliding`; null for
 * any other sentence. The place is a grid point, or `<number> across, <number> down`, which may go
 * on with how many cells `wide` and `high` the picture is.
 */
export function findParsedDrawing(text: string): HywayDrawing | null {
  const [name = "", rest = ""] = getCaptures(DRAW, text) ?? [];
  if (name === "") return null;
  const [place = "", ...endings] = rest.split(SHORT_ENDING);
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
    isCentred: false,
    isStanding: false,
    isPoppingIn: false,
    isDroppingIn: false,
    isFadingOut: false,
  };
  return endings.reduce(
    (ended, ending) => ({ ...ended, ...findDrawingEnding(ending, drawing) }),
    drawing,
  );
}
