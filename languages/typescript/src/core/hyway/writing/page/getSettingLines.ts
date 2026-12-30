import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPageSetting } from "../../HywayPageSetting.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayScope } from "../HywayScope.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getDigits } from "./getDigits.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isSettingsAddress } from "./isSettingsAddress.js";

const SETTINGS = "settings";

/** What a setting is written with, which reads the others by the names of their options. */
const getSettingsScope = ({ game, view, scope }: HywayPagePlan): HywayScope => {
  const fields = [...game.options.fields, ...(view?.options ?? [])];
  return { ...scope, state: { ...scope.state, fields }, locals: new Map() };
};

/** The most a number may be, where the other settings say so. */
const getMostFields = (
  { game }: HywayPagePlan,
  scope: HywayScope,
  { option, range }: HywayPageSetting,
): string[] => {
  if (range === null || getDigits(game, range.to) !== null) return [];
  if (!typeNames.isNumber(getTypeOf(scope, range.to))) {
    throw new RangeError(`hyway cannot say how far "${option}" goes: that is no number`);
  }
  const expressions = new TypeScriptExpressions(scope, SETTINGS, SETTINGS);
  return [`max: ${expressions.getValue(range.to, "")},`];
};

/** What a setting says of itself by the others; none for one that is always the same. */
const getRowLines = (
  plan: HywayPagePlan,
  scope: HywayScope,
  setting: HywayPageSetting,
): string[] => {
  const { option, label, shown } = setting;
  const expressions = new TypeScriptExpressions(scope, SETTINGS, SETTINGS);
  const isWorded = label.every((part) => typeof part === "string");
  const fields = [
    ...(shown === null ? [] : [`isShown: ${expressions.getCondition(shown, "when")},`]),
    ...getMostFields(plan, scope, setting),
    ...(isWorded
      ? []
      : [`label: ${expressions.getValue({ kind: "text", parts: label }, typeNames.text)},`]),
  ];
  if (fields.length === 0) return [];
  return [
    `${toCamelCase(option)}: (form) => {`,
    `const ${SETTINGS} = readSettings(form);`,
    `return { ${fields.join(" ")} };`,
    "},",
  ];
};

/** What starts another game with what the form says. */
const getStartLines = ({ kept, view }: HywayPagePlan): string[] => {
  if (view === null) {
    return ["engine = createEngine(readSettings(form));", ...(kept === null ? [] : ["report();"])];
  }
  const options = view.options.length === 0 ? "" : `, ${SETTINGS}`;
  return [
    `const ${SETTINGS} = readSettings(form);`,
    `view = ${toCamelCase(view.start.phrase)}(createEngine(${SETTINGS})${options});`,
  ];
};

/**
 * What starts another game with the player's settings, how the ones that depend on others are
 * shown, and whether the page's address has them; none for a page without settings.
 */
export function getSettingLines(plan: HywayPagePlan): string[] {
  const { settings } = plan.page;
  if (settings.length === 0) return [];
  const scope = getSettingsScope(plan);
  const rows = settings.flatMap((setting) => getRowLines(plan, scope, setting));
  return [
    "settings: {",
    "apply: (form) => {",
    ...getStartLines(plan),
    "},",
    ...(rows.length === 0 ? [] : ["rows: {", ...rows, "},"]),
    ...(isSettingsAddress(plan.page) ? ["isInAddress: true,"] : []),
    "},",
  ];
}
