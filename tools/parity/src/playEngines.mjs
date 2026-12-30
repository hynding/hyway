import { ENGINE_PLAYERS } from "./ENGINE_PLAYERS.mjs";
import { getComparable } from "./getComparable.mjs";

/** Where the engines part ways, or null when what they gave is the same. */
const findDifference = ([typescript, rust], action) => {
  const [expected, actual] = [getComparable(typescript), getComparable(rust)];
  return expected === actual ? null : { action, typescript: expected, rust: actual };
};

/**
 * Plays both engines alike, up to `count` actions, and stops at the first difference in an answer
 * or a snapshot. Gives that difference, if any, and the statuses the game was in.
 */
export const playEngines = (game, engines, { count, random }) => {
  const { getAction } = ENGINE_PLAYERS[game];
  const statuses = new Set();
  let action = ["start"];
  for (let made = 0; made <= count; made += 1) {
    const snapshots = engines.map((engine) => engine.snapshot());
    const difference = findDifference(snapshots, action);
    if (difference !== null) return { difference, statuses };
    statuses.add(snapshots[0].status);
    action = getAction(random, snapshots[0]);
    const [method, ...inputs] = action;
    const answers = engines.map((engine) => engine[method](...inputs));
    const answered = findDifference(answers, action);
    if (answered !== null) return { difference: answered, statuses };
  }
  return { difference: null, statuses };
};
