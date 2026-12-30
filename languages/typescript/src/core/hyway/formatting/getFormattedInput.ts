import { getCaptures } from "../parsing/getCaptures.js";
import { getFormattedType } from "./getFormattedType.js";

const INPUT = /^_([^_]+)_ is (.+?)( by default .+)?$/;
/** A value in a type's place: the input's default, which its type is read from. */
const VALUE = /^(?:yes|no|no .+|nothing|-?\d.*|".*")$/;

/** An input as `hyway format` writes it, without its `Where`: a name that is its type's own is said once. */
export function getFormattedInput(text: string): string {
  const [name = "", type = "", rest = ""] = getCaptures(INPUT, text) ?? [];
  if (name === "" || VALUE.test(type)) return text;
  const formatted = getFormattedType(type);
  return formatted === `*${name}*` && rest === ""
    ? `_${name}_`
    : `_${name}_ is ${formatted}${rest}`;
}
