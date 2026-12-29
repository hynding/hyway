import { getPictureUrl } from "../getPictureUrl.js";
import { getTypeOf } from "../getTypeOf.js";
import { typeNames } from "../typeNames.js";
import { getControlId } from "./getControlId.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What a page shows for a number that is not there. */
const NOTHING = "–";
const SNAPSHOT = /\bsnapshot\b/;
const STATUS = "status";

/** An object of `entries`, taken from the snapshot when one of them reads it. */
const getSnapshotRead = (entries: readonly string[]): string => {
  const isRead = entries.some((entry) => SNAPSHOT.test(entry));
  return `(${isRead ? "snapshot" : ""}) => ({ ${entries.join(", ")} })`;
};

/** What stands beside the board: texts as they are and numbers, a dash for one that is nothing. */
const getTextLines = ({ page, scope, expressions }: HywayPagePlan): string[] => {
  const texts = page.shows.map(({ label, source }) => {
    const value = expressions.getValue(source, "");
    const type = getTypeOf(scope, source);
    const id = getControlId(label);
    if (type === typeNames.text) return `"${id}": ${value}`;
    if (!typeNames.isNumber(typeNames.getPresent(type))) {
      throw new RangeError(`hyway cannot show "${label}" on a page: it is no number or text`);
    }
    const missing = typeNames.isOptional(type) ? `${value} === null ? "${NOTHING}" : ` : "";
    return `"${id}": ${missing}String(${value})`;
  });
  return [`getTexts: ${getSnapshotRead(texts)},`];
};

/** The pictures that change with the game; the others are in the page itself. */
const getPictureLines = ({ page, expressions }: HywayPagePlan): string[] => {
  const pictures = page.buttons.flatMap(({ name, instead }) => {
    if (instead === null) return [];
    const condition = expressions.getCondition(instead.condition, "when");
    const urls = [instead.picture, `icon ${name}`].map((picture) => `"${getPictureUrl(picture)}"`);
    return [`"${getControlId(name)}-icon": ${condition} ? ${urls.join(" : ")}`];
  });
  return [`getPictures: ${getSnapshotRead(pictures)},`];
};

/** The line that says how the game stands. */
const getMessageLines = ({ page: { message }, scope, expressions }: HywayPagePlan): string[] => {
  if (message === null) return [];
  if (getTypeOf(scope, message) !== typeNames.text) {
    throw new RangeError("hyway cannot show a message that is no text");
  }
  const value = expressions.getValue(message, typeNames.text);
  return [`getMessage: (${SNAPSHOT.test(value) ? "snapshot" : ""}) => ${value},`];
};

/**
 * What a page shows of a snapshot beside its board and what covers it. A game's status is there
 * for the page's styles. Throws a RangeError for a value that is no number or text.
 */
export function getShownLines(plan: HywayPagePlan): string[] {
  const hasStatus = plan.engine.shows.some(
    ({ name, kind }) => name === STATUS && kind === "choice",
  );
  return [
    ...getTextLines(plan),
    ...getPictureLines(plan),
    ...(hasStatus ? [`getStatus: (snapshot) => snapshot.${STATUS},`] : []),
    ...getMessageLines(plan),
  ];
}
