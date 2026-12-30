import { getHywayOutline } from "./getHywayOutline.js";
import { getParsedHyway } from "./getParsedHyway.js";
import type { HywayFile } from "./HywayFile.js";
import type { HywayItem } from "./HywayItem.js";
import type { HywaySuggestion } from "./HywaySuggestion.js";
import { findThrownProblem } from "./reporting/findThrownProblem.js";

type Kind = HywaySuggestion["kind"];

const CHOICE = "|";
const EVENTS = "!";
const PICTURE = "&";
/** What an item of each kind is offered as; a page's own kinds are offered as nothing. */
const ITEM_KINDS: Readonly<Record<string, Kind>> = {
  "@": "type",
  [CHOICE]: "type",
  $: "type",
  "%": "item",
  "?": "item",
  "=": "item",
  "+": "transition",
  "#": "transition",
};
/** What the fields under an item of each kind are; those of a shape are reached through a value of it. */
const FIELD_KINDS: Readonly<Record<string, Kind>> = {
  $: "field",
  "*": "field",
  "@": "field",
  [CHOICE]: "choice word",
  [EVENTS]: "event",
};
const OWN_TYPES: readonly HywaySuggestion[] = [
  { text: "count", kind: "type", about: "A whole number from 0 up" },
  { text: "integer", kind: "type", about: "A whole number" },
  { text: "number", kind: "type", about: "Any number" },
  { text: "text", kind: "type", about: "Words" },
  { text: "yes or no", kind: "type", about: "One of the two" },
];

/** What an item takes and gives (`with point, size, giving yes or no`), then its description. */
const getAbout = ({ inputs, provides, description }: HywayItem): string => {
  const taken = inputs.length === 0 ? "" : `with ${inputs.map(({ name }) => name).join(", ")}`;
  const given = provides === null ? "" : `giving ${provides}`;
  const signature = [taken, given].filter((part) => part !== "").join(", ");
  return [signature, description.join(" ")].filter((part) => part !== "").join(". ");
};

const getItemSuggestions = (item: HywayItem): HywaySuggestion[] => {
  const kind = ITEM_KINDS[item.kind];
  const fieldKind = FIELD_KINDS[item.kind];
  const own = kind === undefined ? [] : [{ text: item.phrase, kind, about: getAbout(item) }];
  if (fieldKind === undefined) return own;
  const fields = item.fields.map(({ name, type, keys }) => ({
    text: name,
    kind: fieldKind,
    about: keys.about ?? (type === "" ? `of ${item.phrase}` : type),
  }));
  return [...own, ...fields];
};

const getFileSuggestions = ({ items, steps }: HywayFile): HywaySuggestion[] => [
  ...items.flatMap(getItemSuggestions),
  ...steps.map(({ word, sentence }) => ({ text: sentence, kind: "step" as const, about: word })),
];

const getPictures = (text: string): HywaySuggestion[] =>
  getHywayOutline(text)
    .filter(({ kind }) => kind === PICTURE)
    .map(({ phrase }) => ({ text: phrase, kind: "picture", about: "" }));

/** What one file adds; a file that cannot be read, as while it is being written, adds its pictures only. */
const getSuggestionsOf = (text: string): HywaySuggestion[] => {
  const isUnreadable = findThrownProblem(() => getParsedHyway(text)) !== null;
  return [...(isUnreadable ? [] : getFileSuggestions(getParsedHyway(text))), ...getPictures(text)];
};

/**
 * Every phrase a game may use, for an editor to offer: hyway's own types, then what the game's
 * `files` and the `wrappings` define, the game's first. What two of them say alike is there once.
 */
export function getHywayGlossary(
  files: readonly string[],
  wrappings: readonly string[],
): HywaySuggestion[] {
  const all = [...OWN_TYPES, ...[...files, ...wrappings].flatMap(getSuggestionsOf)];
  const known = new Map<string, HywaySuggestion>();
  for (const suggestion of all) {
    const key = `${suggestion.kind} ${suggestion.text}`;
    if (!known.has(key)) known.set(key, suggestion);
  }
  return [...known.values()];
}
