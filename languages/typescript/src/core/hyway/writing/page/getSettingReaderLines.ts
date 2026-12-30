import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayField } from "../../HywayField.js";
import { getSettingField } from "./getSettingField.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { HywaySettingField } from "./HywaySettingField.js";

/** What reads each kind of field from the form. */
const READERS = {
  number: "getNumber",
  optional: "findNumber",
  box: "isTicked",
  words: "getTicked",
} as const;

const getReading = ({ option, kind, words }: HywaySettingField): string => {
  const name = toCamelCase(option.name);
  const listed = words.map((word) => `"${toCamelCase(word.name)}"`).join(", ");
  const taken = kind === "words" ? `"${name}", [${listed}]` : `"${name}"`;
  return `${name}: form.${READERS[kind]}(${taken}),`;
};

/** What the options are that no setting is for. */
const getDefaults = (
  { page }: HywayPagePlan,
  fields: readonly HywayField[],
  defaults: string,
): string[] =>
  fields.every(({ name }) => page.settings.some(({ option }) => option === name))
    ? []
    : [`...${defaults},`];

/**
 * The function that reads the options of a game from the form, those no setting is for as they are
 * by default; none for a page without settings. Throws a RangeError for whatever `getSettingField`
 * does.
 */
export function getSettingReaderLines(plan: HywayPagePlan): string[] {
  const { page, game, view, expressions } = plan;
  if (page.settings.length === 0) return [];
  const viewOptions = view?.options ?? [];
  const type = expressions.getTypeName(game.options.phrase);
  return [
    "/** What the form asks for. */",
    `const readSettings = (form: SettingsForm): ${type}${viewOptions.length === 0 ? "" : " & ViewOptions"} => ({`,
    ...getDefaults(plan, game.options.fields, "DEFAULT_OPTIONS"),
    ...getDefaults(plan, viewOptions, "DEFAULT_VIEW_OPTIONS"),
    ...page.settings.map((setting) => getReading(getSettingField(plan, setting))),
    "});",
  ];
}
