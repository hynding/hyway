import { getNanoseconds } from "./getNanoseconds.mjs";
import { game2048Runs } from "./runs/game2048Runs.mjs";
import { iceSlideRuns } from "./runs/iceSlideRuns.mjs";
import { innerCircleRuns } from "./runs/innerCircleRuns.mjs";
import { matchTileGroupRuns } from "./runs/matchTileGroupRuns.mjs";
import { queueSortRuns } from "./runs/queueSortRuns.mjs";
import { runnerRuns } from "./runs/runnerRuns.mjs";
import { shepherdRuns } from "./runs/shepherdRuns.mjs";
import { snakeRuns } from "./runs/snakeRuns.mjs";

const RUNS = [
  ...snakeRuns,
  ...iceSlideRuns,
  ...game2048Runs,
  ...runnerRuns,
  ...queueSortRuns,
  ...matchTileGroupRuns,
  ...shepherdRuns,
  ...innerCircleRuns,
];

/** Only the lines that begin with this are measured; without it, all of them. */
const [, , wanted = ""] = process.argv;

for (const [name, run] of RUNS.filter(([name]) => name.startsWith(wanted))) {
  console.log(`${name}: ${Math.round(getNanoseconds(run)).toLocaleString("en-US")} ns`);
}
