import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import type { HywayLook } from "../../HywayLook.js";
import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/;
const SEEN_THROUGH = /^(.+) at (0|0?\.\d+)$/;
const PAIR = /../g;
const HEX_BASE = 16;
const SHORT_HEX_LENGTH = 4;
const WORDS: Readonly<Record<string, string>> = { white: "#fff", black: "#000" };

const findHex = (value: string): string | null => {
  const hex = WORDS[value] ?? value;
  return HEX.test(hex) ? hex : null;
};

/** The parts of a colour out of 255, such as `15, 29, 43`. */
const getChannels = (hex: string): string => {
  const digits = hex.slice(1);
  const full = hex.length === SHORT_HEX_LENGTH ? digits.replace(/./g, "$&$&") : digits;
  return (full.match(PAIR) ?? []).map((pair) => Number.parseInt(pair, HEX_BASE)).join(", ");
};

/**
 * The CSS of a colour: `#4a752c`, `white`, `black` or a name of the look's `colours`, which may go
 * on with how much of what lies under it it hides (`black at 0.45`); null for any other text.
 */
export function findLookColour(
  { colours }: Pick<HywayLook, "colours">,
  text: string,
): string | null {
  const [seen = text, share = ""] = getPlainCaptures(SEEN_THROUGH, text) ?? [];
  const named = colours.find(({ name }) => name === seen);
  if (named !== undefined && share === "") return `var(--${toHyphenated(named.name)})`;
  const hex = findHex(named?.value ?? seen);
  if (hex === null || share === "") return hex;
  return `rgba(${getChannels(hex)}, ${share})`;
}
