import type { HywayField } from "../../HywayField.js";
import type { HywayPageSetting } from "../../HywayPageSetting.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { HywaySettingField } from "./HywaySettingField.js";

const CHOICE = "|";
/** The kinds of field that are one row, which may come and go. */
const ROW_KINDS: ReadonlySet<string> = new Set(["number", "box"]);

/** The words a list of a choice holds, or none for any other type. */
const getWords = ({ items }: HywayGame, type: string): readonly HywayField[] => {
  if (!typeNames.isList(type)) return [];
  const item = items.get(typeNames.getItem(type));
  return item?.kind === CHOICE ? item.fields : [];
};

const findKind = (type: string, words: readonly HywayField[]): HywaySettingField["kind"] | null => {
  if (type === typeNames.yesOrNo) return "box";
  if (words.length > 0) return "words";
  if (!typeNames.isNumber(typeNames.getPresent(type))) return null;
  return typeNames.isOptional(type) ? "optional" : "number";
};

/** What is wrong with what a line says of a setting of this kind, or null for nothing. */
const findProblem = (
  { range, without, shown }: HywayPageSetting,
  kind: HywaySettingField["kind"],
): string | null => {
  const isNumber = kind === "number" || kind === "optional";
  if (isNumber && range === null) return "it does not say from what number to what";
  if (!isNumber && range !== null) return "it is no number";
  if ((kind === "optional") !== (without !== "")) {
    return kind === "optional" ? 'it does not say "or No"' : "it is never nothing";
  }
  return shown === null || ROW_KINDS.has(kind) ? null : "it is more than one row to show or not";
};

const getRefusal = (option: string, problem: string): RangeError =>
  new RangeError(`hyway cannot ask for "${option}" on a page: ${problem}`);

/**
 * How the page asks for the option of a setting, which is the game's or the page's own. Throws a
 * RangeError for what is no option, for one of a type no field stands for, and for a setting that
 * says of it what its type cannot be.
 */
export function getSettingField(
  { game, view }: HywayPagePlan,
  setting: HywayPageSetting,
): HywaySettingField {
  const option = getFound(
    [...game.options.fields, ...(view?.options ?? [])].find(({ name }) => name === setting.option),
    `"${setting.option}" among the options`,
  );
  const words = getWords(game, option.type);
  const kind = findKind(option.type, words);
  if (kind === null) throw getRefusal(option.name, `no field stands for a ${option.type}`);
  const problem = findProblem(setting, kind);
  if (problem !== null) throw getRefusal(option.name, problem);
  return { setting, option, kind, words };
}
