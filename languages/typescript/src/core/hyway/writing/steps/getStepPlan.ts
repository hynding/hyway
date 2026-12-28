import type { HywayItem } from "../../HywayItem.js";
import type { HywayStep } from "../../HywayStep.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getFound } from "../getFound.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import { typeNames } from "../typeNames.js";
import { findPlaceholderSource } from "./findPlaceholderSource.js";
import { getGameScope } from "./getGameScope.js";
import { getKeptNames } from "./getKeptNames.js";
import type { HywayPlaceholder } from "./HywayPlaceholder.js";
import type { HywayPlaceholderSource } from "./HywayPlaceholderSource.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";

const PLACEHOLDER = /_([^_]+)_/g;
const EVENTS_KIND = "!";
const EVENTS = "events";
const TEXT = "text";

/** The step as an item with no inputs: what its lines are written in the scope of. */
const getStepItem = (phrase: string): HywayItem => ({
  phrase,
  kind: "#",
  isPrivate: false,
  description: [],
  inputs: [],
  value: null,
  provides: null,
  providedAs: {},
  sentences: [],
  fields: [],
  rows: [],
  wraps: {},
  native: {},
});

const getFieldType = (scope: HywayScope, owner: string, name: string): string => {
  const item = owner === "" ? scope.state : scope.items.get(owner);
  return item?.fields.find((field) => field.name === name)?.type ?? "";
};

const getInputType = (scope: HywayScope, phrase: string, index: number): string =>
  scope.items.get(phrase)?.inputs[index]?.type ?? "";

const getSourceType = (scope: HywayScope, source: HywayPlaceholderSource): string => {
  switch (source.kind) {
    case "written":
      return source.type;
    case "input":
      return getInputType(scope, source.phrase, source.index);
    case "field":
      return getFieldType(scope, source.owner, source.name);
    case "like": {
      const type = getTypeOf(scope, source.expression);
      return source.isItem ? typeNames.getItem(type) : type;
    }
    case "count":
      return typeNames.count;
    case "items":
      return typeNames.toList(getSourceType(scope, source.of));
  }
};

const isPlain = (type: string): boolean => typeNames.isNumber(type) || type === TEXT;
const isUse = (line: HywayStepLine): boolean => line.kind !== "written";

const getPlaceholder = (scope: HywayScope, step: HywayStep, name: string): HywayPlaceholder => {
  const source = getFound(
    findPlaceholderSource(step.lines, name),
    `the type of "${name}" in the step "${step.sentence}"`,
  );
  const type = getSourceType(scope, source);
  // A number compared with one that may be nothing is still a number.
  const present = typeNames.getPresent(type);
  if (isPlain(present)) return { name, type: present, source, use: "plain" };
  // A `where ... written` line gives the type; whether the text is read is up to the other lines.
  const used = findPlaceholderSource(step.lines.filter(isUse), name);
  return { name, type, source, use: used?.kind === "like" ? "compared" : "read" };
};

/**
 * How one step of the game is written: its placeholders with their types, and the scope of
 * its lines. Throws a RangeError when no line of the step fixes a placeholder's type.
 */
export function getStepPlan(game: HywayGame, step: HywayStep): HywayStepPlan {
  const { options } = game;
  const events = game.file.items.find((item) => item.kind === EVENTS_KIND);
  const locals = new Map(getKeptNames(game).map(({ name, type }) => [name, type]));
  // The world holds the options, whether or not the state does.
  locals.set(options.phrase, options.phrase);
  if (events !== undefined) locals.set(EVENTS, typeNames.toList(events.phrase));
  const scope = { ...getGameScope(game), item: getStepItem(step.sentence), locals };
  const placeholders = [...step.sentence.matchAll(PLACEHOLDER)].map(([, name = ""]) =>
    getPlaceholder(scope, step, name),
  );
  for (const { name, type, use } of placeholders) {
    locals.set(name, use === "compared" ? TEXT : type);
  }
  return { step, placeholders, scope };
}
