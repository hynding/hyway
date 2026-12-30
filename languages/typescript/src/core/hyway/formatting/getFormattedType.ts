import { getCaptures } from "../parsing/getCaptures.js";

/** What a type is made of; anything else is kept as it is written. */
const TYPE = /^[a-z0-9<>, ]+$/;
const LIST = /^list of (.+)$/;
const RULE = /^rule (?:of (.+) )?giving (.+)$/;
const OPTIONAL = /^(.+) or nothing$/;
const PLACEHOLDER = /^<.+>$/;
const NOTHING = "nothing";
const QUESTION = "yes or no";
const EARLIER_QUESTION = /\bboolean\b/g;
const TYPE_MARK = /\*/g;
const SEPARATOR = /, */;

/** Reads `rule of <types> giving <type>`, with stars; null when `type` is not one. */
const findRule = (type: string): string | null => {
  const [inputs = "", given = ""] = getCaptures(RULE, type) ?? [];
  if (given === "") return null;
  const asked = inputs === "" ? "" : `of ${inputs.split(SEPARATOR).map(getStarred).join(", ")} `;
  return `rule ${asked}giving ${given === QUESTION ? given : getStarred(given)}`;
};

function getStarred(type: string): string {
  const rule = findRule(type);
  if (rule !== null) return rule;
  const [present] = getCaptures(OPTIONAL, type) ?? [];
  if (present !== undefined) return `${getStarred(present)} or nothing`;
  const [item] = getCaptures(LIST, type) ?? [];
  if (item !== undefined) return `list of ${getStarred(item)}`;
  return PLACEHOLDER.test(type) || type === NOTHING ? type : `*${type}*`;
}

/**
 * A type with a star on each side of every name in it, and `yes or no` for the earlier
 * `boolean`. What is not a type is given back as it is.
 */
export function getFormattedType(text: string): string {
  const type = text.replace(TYPE_MARK, "").replace(EARLIER_QUESTION, QUESTION);
  return TYPE.test(type) ? getStarred(type) : text;
}
