import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getFound } from "../getFound.js";
import { getControlId } from "./getControlId.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * What starts another game with the player's settings, the options no setting is for as they are
 * by default; none for a page without settings. Throws a RangeError for what is no option.
 */
export function getSettingLines({ page, game, kept }: HywayPagePlan): string[] {
  const { settings } = page;
  if (settings.length === 0) return [];
  const { fields } = game.options;
  const values = settings.map(({ label, option }) => {
    const { name } = getFound(
      fields.find((field) => field.name === option),
      `"${option}" among the options`,
    );
    return `${toCamelCase(name)}: getSetting("${getControlId(label)}")`;
  });
  const isWhole = fields.every(({ name }) => settings.some(({ option }) => option === name));
  const options = isWhole ? values : ["...DEFAULT_OPTIONS", ...values];
  return [
    "applySettings: (getSetting) => {",
    `engine = createEngine({ ${options.join(", ")} });`,
    ...(kept === null ? [] : ["report();"]),
    "},",
  ];
}
