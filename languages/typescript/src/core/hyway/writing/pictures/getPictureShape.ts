import { getPlainCaptures } from "../../parsing/getPlainCaptures.js";
import { getPictureRefusal } from "./getPictureRefusal.js";
import type { PictureShape } from "./PictureShape.js";

/** What the shapes of a file may name: its parts and its inks. */
interface Names {
  readonly parts: ReadonlySet<string>;
  readonly inks: Readonly<Record<string, string>>;
}

type Start = Pick<PictureShape, "kind" | "subject"> & { readonly rest: string };

/** A comma parts what is said of a shape, but for one in the words of a text or in `hsl(...)`. */
const SEPARATOR = /, (?![^()"]*\))(?=(?:[^"]*"[^"]*")*[^"]*$)/;
const PLAIN = /^(box|circle|oval|together)(?: (at .+))?$/;
/** The shapes that hold something: its points, its curves or its words, and then its place. */
const HOLDING: readonly (readonly [kind: PictureShape["kind"], pattern: RegExp])[] = [
  ["line", /^line from (.+)$/],
  ["path", /^path (.+)$/],
  ["text", /^text "(.*)"(?: (at .+))?$/],
];
const PART = /^(.+?)(?: (at .+))?$/;
/** A number, or the blank of one, and what it measures. */
const MEASURE = /^(?:at )?(-?[\d.]+|\{[^{}]+\}) (across|down|wide|high|round|tall|thick)$/;

const isPlainKind = (word: string): word is "box" | "circle" | "oval" | "together" =>
  word === "box" || word === "circle" || word === "oval" || word === "together";

const findPart = (text: string, parts: ReadonlySet<string>): Start | null => {
  const [subject = "", rest = ""] = getPlainCaptures(PART, text) ?? [];
  return parts.has(subject) ? { kind: "part", subject, rest } : null;
};

const findStart = (text: string, parts: ReadonlySet<string>): Start | null => {
  const [plain = "", place = ""] = getPlainCaptures(PLAIN, text) ?? [];
  if (isPlainKind(plain)) return { kind: plain, subject: "", rest: place };
  for (const [kind, pattern] of HOLDING) {
    const [subject, rest = ""] = getPlainCaptures(pattern, text) ?? [];
    if (subject !== undefined) return { kind, subject, rest };
  }
  return findPart(text, parts);
};

/**
 * Reads a line that draws a shape: `box at 4 across, 4 down, 92 wide, 92 high, 30 round, filled
 * #4674e9`. An ink stands for what the file says it is. Throws a RangeError for a line that starts
 * with no shape and no part of the file.
 */
export function getPictureShape(line: string, { parts, inks }: Names): PictureShape {
  const [first = "", ...others] = line.split(SEPARATOR);
  const start = findStart(first, parts);
  if (start === null) throw getPictureRefusal(line);
  const phrases = [...(start.rest === "" ? [] : [start.rest]), ...others].flatMap((phrase) => {
    const ink = inks[phrase];
    return ink === undefined ? [phrase] : ink.split(SEPARATOR);
  });
  const read = phrases.map((phrase) => getPlainCaptures(MEASURE, phrase));
  return {
    kind: start.kind,
    subject: start.subject,
    measures: Object.fromEntries(
      read.flatMap((captures) => {
        const [number = "", measure = ""] = captures ?? [];
        return captures === null ? [] : [[measure, number]];
      }),
    ),
    says: phrases.filter((_, index) => read[index] === null),
    line,
  };
}
