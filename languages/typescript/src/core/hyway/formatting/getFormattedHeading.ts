import { getPlainCaptures } from "../parsing/getPlainCaptures.js";
import { getFormattedType } from "./getFormattedType.js";
import { hywayKinds } from "./hywayKinds.js";

const KIND_HEADING = /^(.+) \((~|private(?= ))? *([^()~ ]+)\)$/;
const TABLE_HEADING = /^(.+) = (list of .+)$/;
/** Headings that were called something else. */
const EARLIER: Readonly<Record<string, string>> = { Sentences: "Steps" };

/** A heading with its kind's symbol; null when it has no kind. */
const findItemHeading = (text: string): string | null => {
  const [phrase = "", privacy = "", kind = ""] = getPlainCaptures(KIND_HEADING, text) ?? [];
  const symbol = hywayKinds.findSymbol(kind);
  if (symbol === null) return null;
  return `${phrase} (${privacy === "" ? "" : "~"}${symbol})`;
};

/** A heading with its kind's symbol for the kind's word, and with stars on the type of a table. */
export function getFormattedHeading(text: string): string {
  const [table = "", type = ""] = getPlainCaptures(TABLE_HEADING, text) ?? [];
  if (table !== "") return `${table} = ${getFormattedType(type)}`;
  return findItemHeading(text) ?? EARLIER[text] ?? text;
}
