import type { HywayExpression } from "../../HywayExpression.js";
import { getFound } from "../getFound.js";
import { getControlId } from "./getControlId.js";
import { getDigits } from "./getDigits.js";
import { getEscapedHtml } from "./getEscapedHtml.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The number an end of a setting stands for, which HTML has as digits. */
const getEnd = ({ game }: HywayPagePlan, label: string, end: HywayExpression): string => {
  const digits = getDigits(game, end);
  if (digits !== null) return digits;
  throw new RangeError(`hyway cannot say how far "${label}" goes: that is no number of the game's`);
};

/**
 * The form the player starts another game with; none for a page without settings. Throws a
 * RangeError for a setting of what is no option, and for one that goes to what is no number.
 */
export function getSettingsHtml(plan: HywayPagePlan): string[] {
  const { settings } = plan.page;
  if (settings.length === 0) return [];
  const fields = settings.map(({ label, option, from, to }) => {
    const { keys } = getFound(
      plan.game.options.fields.find(({ name }) => name === option),
      `"${option}" among the options`,
    );
    const attributes = [
      `id="${getControlId(label)}"`,
      'type="number"',
      `min="${getEnd(plan, label, from)}"`,
      `max="${getEnd(plan, label, to)}"`,
      `value="${keys.default ?? ""}"`,
      "required",
    ];
    return `<label>${getEscapedHtml(label)} <input ${attributes.join(" ")} /></label>`;
  });
  return [
    '<form id="settings" class="settings" aria-label="New game">',
    ...fields,
    '<button type="submit">New game</button>',
    "</form>",
  ];
}
