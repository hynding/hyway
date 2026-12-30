import type { HywayDrawing } from "../HywayDrawing.js";
import type { HywayExpression } from "../HywayExpression.js";
import type { HywayPicture } from "../HywayPicture.js";
import { getPicturePath } from "./getPicturePath.js";
import { getPictureUrl } from "./getPictureUrl.js";
import { getSizedPicture } from "./getSizedPicture.js";
import { getTypeOf } from "./getTypeOf.js";
import { getTypeScriptPose } from "./getTypeScriptPose.js";
import type { HywayScope } from "./HywayScope.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

/** What a picture is written with. */
interface Context {
  readonly scope: HywayScope;
  readonly expressions: TypeScriptExpressions;
}

/** What `## Pictures` says of what a drawing shows: how the code reaches it, and all it may be. */
interface Sized {
  readonly path: string;
  readonly pictures: readonly HywayPicture[];
}

type Drawing = Pick<HywayDrawing, "picture" | "wide" | "high" | "posed"> & {
  readonly text: string;
};

/** Stands for a number in a picture's name while the name is made a file's. */
const HELD = "000";
const CHOICE = "|";

/** The pictures called by the words of a choice, for a drawing that names its picture by one. */
const findChosen = (
  { scope, expressions }: Context,
  name: string | HywayExpression | undefined,
): Sized | null => {
  if (typeof name !== "object") return null;
  const choice = scope.items.get(getTypeOf(scope, name));
  if (choice?.kind !== CHOICE) return null;
  return {
    path: `PICTURES[${expressions.getValue(name, "")}]`,
    pictures: choice.fields.map((word) => getSizedPicture(scope, word.name)),
  };
};

/** What `## Pictures` says of a drawing's picture, or null for one it does not have. */
const findSized = (context: Context, { picture }: Drawing): Sized | null => {
  const [first, ...others] = picture;
  const chosen = others.length === 0 ? findChosen(context, first) : null;
  if (chosen !== null) return chosen;
  const name = picture.every((part) => typeof part === "string") ? picture.join("") : "";
  const sized = context.scope.pictures?.get(name);
  return sized === undefined ? null : { path: getPicturePath(name), pictures: [sized] };
};

/** Where the picture is loaded from, with the numbers in its name in place: `tile-${tile.value}.svg`. */
const getUrl = ({ scope, expressions }: Context, { picture, text }: Drawing): string => {
  const names = picture.filter((part) => typeof part === "string");
  if (names.length === picture.length) return `"${getPictureUrl(names.join(""))}"`;
  const numbers = picture.filter((part) => typeof part !== "string");
  if (numbers.some((number) => !typeNames.isNumber(getTypeOf(scope, number)))) {
    throw new RangeError(`hyway cannot name a picture by what is no number: "${text}"`);
  }
  // Each number is a word of the name until the name is a file's.
  const name = picture.map((part) => (typeof part === "string" ? part : HELD)).join("");
  const values = numbers.map((number) => `\${${expressions.getValue(number, "")}}`);
  const url = values.reduce(
    (written, value) => written.replace(HELD, () => value),
    getPictureUrl(name),
  );
  return `\`${url}\``;
};

/** Which frame of a picture shows, where its file has several or the drawing poses it. */
const getFrameFields = (
  context: Context,
  { path, pictures }: Sized,
  posed: Drawing["posed"],
): string[] => {
  if (posed !== null) {
    const pose = getTypeScriptPose(context, posed.pose, pictures);
    const ticks = context.expressions.getValue(posed.ticks, "");
    return [`frame: getPosedFrame(${path}, ${pose}, ${ticks})`];
  }
  const isFramed = pictures.some(({ frames }) => frames > 1);
  return isFramed ? [`frame: { index: 0, count: ${path}.frames }`] : [];
};

/**
 * What a sprite shows, as its fields: where the picture is loaded from, and for one that a page's
 * `## Pictures` has, how large it is unless the drawing says so, and which frame of it shows.
 * Throws a RangeError for what is no number nor choice in the picture's name, for a choice with a
 * word that is not under `## Pictures`, and for the pose of a picture that is not there either.
 */
export function getTypeScriptPicture(context: Context, drawing: Drawing): string[] {
  const { wide, high, posed, text } = drawing;
  const sized = findSized(context, drawing);
  if (sized === null) {
    if (posed === null) return [`url: ${getUrl(context, drawing)}`];
    throw new RangeError(`hyway cannot pose what is not under "## Pictures": "${text}"`);
  }
  return [
    `url: ${sized.path}.url`,
    ...(wide === null && high === null ? [`size: ${sized.path}.size`] : []),
    ...getFrameFields(context, sized, posed),
  ];
}
