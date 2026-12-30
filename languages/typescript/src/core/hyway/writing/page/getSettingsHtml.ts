import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayPageSetting } from "../../HywayPageSetting.js";
import { getDefaultExpressions } from "../getDefaultExpressions.js";
import { getDigits } from "./getDigits.js";
import { getEscapedHtml } from "./getEscapedHtml.js";
import { getSettingField } from "./getSettingField.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { HywaySettingField } from "./HywaySettingField.js";

const NOTHING = "nothing";
const YES = "yes";
const NONE = "none";

/** The words of a label; a value in it is put there once the page runs. */
const getWords = ({ label }: HywayPageSetting): string =>
  getEscapedHtml(label.map((part) => (typeof part === "string" ? part : "")).join(""));

const getBox = (name: string, attributes: readonly string[], label: string): string => {
  const input = ['type="checkbox"', `name="${name}"`, ...attributes].join(" ");
  return `<label class="check"><input ${input} /> <span>${label}</span></label>`;
};

/** The number the range of a setting starts at, which HTML has as digits. */
const getStart = ({ game }: HywayPagePlan, setting: HywayPageSetting): string => {
  const digits = setting.range === null ? null : getDigits(game, setting.range.from);
  if (digits !== null) return digits;
  throw new RangeError(
    `hyway cannot say where "${setting.option}" starts: that is no number of the game's`,
  );
};

/** What the options are by default, as an expression each. */
const getDefaults = ({ option }: HywaySettingField): readonly HywayExpression[] =>
  getDefaultExpressions(option);

const isDefault = (field: HywaySettingField, name: string): boolean =>
  getDefaults(field).some((value) => value.kind === "name" && value.name === name);

/** The row of a number, and under one that may be nothing the box that says it is. */
const getNumberLines = (plan: HywayPagePlan, field: HywaySettingField): string[] => {
  const { setting, option } = field;
  const name = toCamelCase(option.name);
  const start = getStart(plan, setting);
  const most = setting.range === null ? null : getDigits(plan.game, setting.range.to);
  const isNothing = isDefault(field, NOTHING);
  const attributes = [
    'type="number"',
    `name="${name}"`,
    `min="${start}"`,
    ...(most === null ? [] : [`max="${most}"`]),
    `value="${isNothing ? start : (option.keys.default ?? "")}"`,
    "required",
  ];
  const checked = isNothing ? ["checked"] : [];
  return [
    `<label><span>${getWords(setting)}</span> <input ${attributes.join(" ")} /></label>`,
    ...(field.kind === "optional"
      ? [getBox(name, [`value="${NONE}"`, ...checked], getEscapedHtml(setting.without))]
      : []),
  ];
};

/** One box for each word of a choice, under what they are for. */
const getWordLines = (field: HywaySettingField): string[] => {
  const name = toCamelCase(field.option.name);
  const boxes = field.words.map((word) => {
    const checked = isDefault(field, word.name) ? ["checked"] : [];
    const label = word.name.charAt(0).toUpperCase() + word.name.slice(1);
    return getBox(name, [`value="${toCamelCase(word.name)}"`, ...checked], getEscapedHtml(label));
  });
  return ["<fieldset>", `<legend>${getWords(field.setting)}</legend>`, ...boxes, "</fieldset>"];
};

const getFieldLines = (plan: HywayPagePlan, setting: HywayPageSetting): string[] => {
  const field = getSettingField(plan, setting);
  if (field.kind === "words") return getWordLines(field);
  if (field.kind !== "box") return getNumberLines(plan, field);
  const checked = isDefault(field, YES) ? ["checked"] : [];
  return [getBox(toCamelCase(field.option.name), checked, getWords(setting))];
};

/** The settings in the order the page says them, those under one heading together. */
const getGroupedLines = (plan: HywayPagePlan): string[] => {
  const { settings } = plan.page;
  return settings.flatMap((setting, place) => {
    const { group } = setting;
    const isFirst = group !== "" && settings[place - 1]?.group !== group;
    const isLast = group !== "" && settings[place + 1]?.group !== group;
    return [
      ...(isFirst ? ["<fieldset>", `<legend>${getEscapedHtml(group)}</legend>`] : []),
      ...getFieldLines(plan, setting),
      ...(isLast ? ["</fieldset>"] : []),
    ];
  });
};

/**
 * The form the player starts another game with; none for a page without settings. Throws a
 * RangeError for whatever `getSettingField` does, and for a number that starts at what is none.
 */
export function getSettingsHtml(plan: HywayPagePlan): string[] {
  if (plan.page.settings.length === 0) return [];
  return [
    '<form id="settings" class="settings" aria-label="New game">',
    ...getGroupedLines(plan),
    '<p id="settings-problem" class="problem" role="alert"></p>',
    '<button type="submit">New game</button>',
    "</form>",
  ];
}
