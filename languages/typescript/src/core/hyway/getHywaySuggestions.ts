import type { HywaySuggestion } from "./HywaySuggestion.js";

type Kind = HywaySuggestion["kind"];

/** What may be offered where a line has got to, and how many of its last letters it would replace. */
interface HywayOffer {
  readonly length: number;
  readonly suggestions: readonly HywaySuggestion[];
}

/** A place in a line where only some kinds fit: `typed` catches what of the phrase is there so far. */
interface Place {
  readonly typed: RegExp;
  readonly kinds: readonly Kind[];
}

const BLOCK_LINE = /^ {4}/;
const HEADING = /^#{1,2} /;
const SCENARIO = /^ {4}(?:Scenario|Background|Rule|@)/;
const BLOCK_START = /^ {4}\S/;
const STEP: Place = { typed: /^ +(?:Given|When|Then|And|But) (.*)$/, kinds: ["step"] };
/** A `*` that opens a type, with no `*` before it that it could close. */
const MARKED_TYPE: Place = { typed: /^[^*]*(?:\*[^*]*\*[^*]*)*\*((?! )[^*]*)$/, kinds: ["type"] };
/** The places in a sentence where fewer kinds fit, tried in order before the rest of them. */
const PLACES: readonly Place[] = [
  { typed: /^ +(?:Then )?do ([^,]*)$/, kinds: ["transition"] },
  { typed: /^ +(?:Then )?emit ([^,]*)$/, kinds: ["event"] },
  { typed: /^ +(?:Then )?draw ([^,]*)$/, kinds: ["picture"] },
  { typed: /^ +[a-z ]+: ([^:]*)$/, kinds: ["type"] },
  { typed: /^ +(?:Then )?([a-z]+)$/, kinds: ["word"] },
];
const ANYWHERE: readonly Kind[] = ["name", "field", "item", "choice word"];
const TYPE_END = "*";
const WORD_START = /(?<![\w"])\w/g;
const INTRODUCED = /_([a-z][a-z0-9 ]*)_/g;
const NOTHING: HywayOffer = { length: 0, suggestions: [] };

const SENTENCE_WORDS: readonly HywaySuggestion[] = [
  { text: "let _name_ be ", kind: "word", about: "Names a value" },
  { text: "set ", kind: "word", about: "Changes a field of the state" },
  { text: "add ", kind: "word", about: "Adds to a number or a list" },
  { text: "take ", kind: "word", about: "Takes from a number" },
  { text: "remove ", kind: "word", about: "Removes from a list" },
  { text: "do ", kind: "word", about: "Runs a transition" },
  { text: "emit ", kind: "word", about: "Reports an event" },
  { text: "give ", kind: "word", about: "Ends with a value" },
  { text: "stop", kind: "word", about: "Ends here" },
  { text: "when ", kind: "word", about: "Runs what is under it if a condition holds" },
  { text: "otherwise", kind: "word", about: "Runs what is under it if no `when` above did" },
  {
    text: "each _item_ in ",
    kind: "word",
    about: "Runs what is under it for every item of a list",
  },
  { text: "refuse with ", kind: "word", about: "Fails with a message" },
];

/** The suggestions of `kinds` that begin with `typed`, but for one that is already all there. */
const getMatching = (
  suggestions: readonly HywaySuggestion[],
  kinds: readonly Kind[],
  typed: string,
): HywaySuggestion[] =>
  kinds.flatMap((kind) =>
    suggestions.filter(
      ({ kind: own, text }) => own === kind && text.startsWith(typed) && text !== typed,
    ),
  );

const findOfferAt = (
  line: string,
  { typed, kinds }: Place,
  suggestions: readonly HywaySuggestion[],
): HywayOffer | null => {
  const said = typed.exec(line)?.[1];
  if (said === undefined) return null;
  const matching = getMatching(suggestions, kinds, said);
  return matching.length === 0 ? null : { length: said.length, suggestions: matching };
};

/** What the longest run of whole words at the end of the line begins. */
const getOfferAnywhere = (line: string, suggestions: readonly HywaySuggestion[]): HywayOffer => {
  for (const { index } of line.matchAll(WORD_START)) {
    const typed = line.slice(index);
    const matching = getMatching(suggestions, ANYWHERE, typed);
    if (matching.length > 0) return { length: typed.length, suggestions: matching };
  }
  return NOTHING;
};

/** The names introduced since the heading above. */
const getNames = (lines: readonly string[]): HywaySuggestion[] => {
  const introduced = lines.flatMap((line) =>
    [...line.matchAll(INTRODUCED)].map(([, name = ""]) => name),
  );
  return [...new Set(introduced)].map((text) => ({ text, kind: "name", about: "" }));
};

const isInScenario = (lines: readonly string[]): boolean =>
  SCENARIO.test(lines.filter((line) => BLOCK_START.test(line)).at(-1) ?? "");

/**
 * What an editor may offer at the end of `before`, a hyway file's text up to where it is being
 * written: a type after a `*`, a transition after `do`, an event after `emit`, a step in a
 * scenario, and otherwise the names, fields and items that begin as the line ends. `glossary` is
 * what `getHywayGlossary` gives for the file's game.
 */
export function getHywaySuggestions(
  before: string,
  glossary: readonly HywaySuggestion[],
): HywayOffer {
  const lines = before.split("\n");
  const line = lines.at(-1) ?? "";
  if (!BLOCK_LINE.test(line)) return NOTHING;
  const item = lines.slice(lines.findLastIndex((above) => HEADING.test(above)) + 1);
  if (isInScenario(item)) return findOfferAt(line, STEP, glossary) ?? NOTHING;
  const type = findOfferAt(line, MARKED_TYPE, glossary);
  if (type !== null) {
    const suggestions = type.suggestions.map((each) => ({
      ...each,
      text: `${each.text}${TYPE_END}`,
    }));
    return { ...type, suggestions };
  }
  const known = [...getNames(item.slice(0, -1)), ...SENTENCE_WORDS, ...glossary];
  for (const place of PLACES) {
    const offer = findOfferAt(line, place, known);
    if (offer !== null) return offer;
  }
  return getOfferAnywhere(line, known);
}
