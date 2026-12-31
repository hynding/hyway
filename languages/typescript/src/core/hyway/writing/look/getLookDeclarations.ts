import type { HywayLook } from "../../HywayLook.js";
import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import { findLookColour } from "./findLookColour.js";

type Colours = Pick<HywayLook, "colours">;

const ON = /^(?:(.+) )?on (.+)$/;
const RUN = /^from (.+) to (.+)$/;
const LINED = /^lined (.+)$/;
const RINGED = /^ringed (.+)$/;

/** What each phrase comes to in CSS; `$1` and `$2` are its numbers. */
const PHRASES: readonly (readonly [phrase: RegExp, declaration: string])[] = [
  [/^([\d.]+) tall$/, "font-size: $1px;"],
  [/^bold$/, "font-weight: 700;"],
  [/^capitals$/, "text-transform: uppercase;"],
  [/^spaced$/, "letter-spacing: 0.05em;"],
  [/^centred$/, "text-align: center;"],
  [/^([\d.]+) round$/, "border-radius: $1px;"],
  [/^([\d.]+) round at the top$/, "border-radius: $1px $1px 0 0;"],
  [/^([\d.]+) inside$/, "padding: $1px;"],
  [/^([\d.]+) by ([\d.]+) inside$/, "padding: $1px $2px;"],
  [/^([\d.]+) apart$/, "gap: $1px;"],
  [/^([\d.]+) wide$/, "width: $1px;"],
  [/^at most ([\d.]+) wide$/, "max-width: $1px;"],
  [/^faded to ([\d.]+)$/, "opacity: $1;"],
  [/^shaded$/, "box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);"],
  [/^stretched$/, "flex: 1;"],
  [/^under their labels$/, "display: block; margin-left: 0;"],
  [/^in ([A-Za-z][\w-]*)$/, "font-family: $1, Helvetica, Arial, sans-serif;"],
  [/^in ([A-Za-z][\w-]*(?: [\w-]+)+)$/, 'font-family: "$1", Helvetica, Arial, sans-serif;'],
];

/** What a part lies on: a colour, or one that runs into another from the middle of its top edge. */
const findPaint = (look: Colours, text: string): string | null => {
  const [from = "", to = ""] = getPlainCaptures(RUN, text) ?? [];
  if (from === "") return findLookColour(look, text);
  const [first, last] = [from, to].map((colour) => findLookColour(look, colour));
  if (typeof first !== "string" || typeof last !== "string") return null;
  return `radial-gradient(circle at 50% 0%, ${first}, ${last} 70%)`;
};

const findPainted = (look: Colours, phrase: string): string | null => {
  const [ink = "", ground = ""] = getPlainCaptures(ON, phrase) ?? [phrase];
  const color = ink === "" ? "" : findLookColour(look, ink);
  const background = ground === "" ? "" : findPaint(look, ground);
  if (color === null || background === null) return null;
  return [
    ...(color === "" ? [] : [`color: ${color};`]),
    ...(background === "" ? [] : [`background: ${background};`]),
  ].join(" ");
};

/** What a line in a colour round a part comes to: one it makes room for, or one that lies outside. */
const findLine = (look: Colours, phrase: string): string | null => {
  const [lined = ""] = getPlainCaptures(LINED, phrase) ?? [];
  const [ringed = ""] = getPlainCaptures(RINGED, phrase) ?? [];
  if (lined === "" && ringed === "") return null;
  const colour = findLookColour(look, lined === "" ? ringed : lined);
  if (colour === null) return null;
  return lined === "" ? `box-shadow: 0 0 0 3px ${colour};` : `border: 1px solid ${colour};`;
};

/**
 * What a phrase of a part comes to in CSS: `28 tall`, `8 round at the top`, `white on #4a752c`,
 * `on from sky to sea`, `lined ice`. Throws a RangeError for any other phrase.
 */
export function getLookDeclarations(look: Colours, phrase: string): string {
  for (const [pattern, declaration] of PHRASES) {
    if (pattern.test(phrase)) return phrase.replace(pattern, declaration);
  }
  const declarations = findLine(look, phrase) ?? findPainted(look, phrase);
  if (declarations === null) throw new RangeError(`hyway cannot read "${phrase}" in a look`);
  return declarations;
}
