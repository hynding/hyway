import { getSoftmax } from "../../math/statistics/getSoftmax.js";

/** The preferences of a state after an action turned out `amount` better than expected. */
export const getRaisedPreferences = (
  preferences: readonly number[],
  action: number,
  amount: number,
): number[] => {
  const chances = getSoftmax(preferences);
  return preferences.map(
    (preference, other) =>
      preference + amount * ((other === action ? 1 : 0) - (chances[other] ?? 0)),
  );
};
