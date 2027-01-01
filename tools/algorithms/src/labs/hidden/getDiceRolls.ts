import { getRequiredItem, getWeightedIndex } from "hyway/core";
import { TRUE_MODEL } from "./constants.ts";

/** Rolls, each numbered from 0, and which die each was made with. */
interface DiceRolls {
  readonly dice: readonly number[];
  readonly rolls: readonly number[];
}

/** What a player with two dice rolls. */
export const getDiceRolls = (count: number, random: () => number): DiceRolls => {
  const getPicked = (chances: readonly number[] = []): number =>
    getWeightedIndex(chances, random) ?? 0;
  const dice: number[] = [];
  const rolls: number[] = [];
  let die = getPicked(TRUE_MODEL.start);
  for (let roll = 0; roll < count; roll++) {
    dice.push(die);
    rolls.push(getPicked(getRequiredItem(TRUE_MODEL.emissions, die)));
    die = getPicked(getRequiredItem(TRUE_MODEL.transitions, die));
  }
  return { dice, rolls };
};
