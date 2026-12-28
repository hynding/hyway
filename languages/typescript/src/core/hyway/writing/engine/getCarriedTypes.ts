import type { HywayField } from "../../HywayField.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { findCarriedParts } from "./findCarriedParts.js";
import { getFlatShown } from "./getFlatShown.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";

const getParts = (game: HywayGame, event: HywayField, carried: HywayField): HywayItem[] => {
  const parts = findCarriedParts(game, carried.type);
  if (parts !== null) return parts;
  throw new RangeError(
    `hyway cannot report "${event.name}" with "${carried.name}", a ${carried.type}, through an engine yet`,
  );
};

/**
 * The choices and shapes the engine's flat arrays carry, in the events it reports and in the
 * values it shows, each once and after the ones it is made of. Throws a RangeError for an
 * event with a value no flat array carries.
 */
export function getCarriedTypes(game: HywayGame, plan: HywayEnginePlan): HywayItem[] {
  const reported = plan.reported?.fields ?? [];
  return [
    ...new Set([
      ...reported.flatMap((event) =>
        event.fields.flatMap((carried) => getParts(game, event, carried)),
      ),
      ...getFlatShown(plan).flatMap((shown) => findCarriedParts(game, shown.type) ?? []),
    ]),
  ];
}
