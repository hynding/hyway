import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import type { PicturePaints } from "./PicturePaints.js";

const PAINTED = /^(filled|lined) (.+)$/;
const PAINTED_AS: Readonly<Record<string, string>> = { filled: "fill", lined: "stroke" };

/** What each phrase comes to in an SVG; `$1` and `$2` are its numbers. */
const PHRASES: readonly (readonly [phrase: RegExp, attributes: string])[] = [
  [/^faded to ([\d.]+)$/, 'opacity="$1"'],
  // Round ends would close the gaps between the dashes.
  [/^dashed ([\d.]+) by ([\d.]+)$/, 'stroke-dasharray="$1 $2" stroke-linecap="butt"'],
  [/^bold$/, 'font-weight="700"'],
  [/^pierced$/, 'fill-rule="evenodd"'],
];

/** The attributes that say how a shape is painted; null for a phrase that says nothing of that. */
export function findPaintAttributes(phrase: string, paints: PicturePaints): string | null {
  const [way = "", text = ""] = getPlainCaptures(PAINTED, phrase) ?? [];
  const paint = way === "" ? null : paints.findPaint(text);
  if (paint !== null) return `${PAINTED_AS[way] ?? ""}="${paint}"`;
  const [pattern, attributes] = PHRASES.find(([known]) => known.test(phrase)) ?? [];
  if (pattern === undefined || attributes === undefined) return null;
  return phrase.replace(pattern, attributes);
}
