import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getToggledText } from "../../lab/getToggledText.ts";
import type { Lab } from "../../lab/Lab.ts";
import { CELL, GRID, SCENE, SETTINGS } from "./constants.ts";
import { getLowestCostsRun } from "./getLowestCostsRun.ts";
import { getPathMap } from "./getPathMap.ts";
import { getSearchRun } from "./getSearchRun.ts";
import { PATH_METHODS } from "./PATH_METHODS.ts";

/** Searches for a way across a map with walls and mud. */
export const pathLab: Lab = {
  id: "paths",
  title: "Find a way",
  section: "Search and optimization",
  summary:
    "A map with walls, which are closed, and mud, which costs four steps instead of one. Each search looks at cells in an order of its own.",
  size: SCENE,
  settings: [getMethodSetting(PATH_METHODS, "a-star"), ...SETTINGS],
  pressing: {
    hint: "Press a cell to put a wall there or take it away.",
    reach: CELL,
    getPressed: (values, { x, y }) => {
      const column = Math.min(Math.floor(x / CELL), GRID.width - 1);
      const row = Math.min(Math.floor(y / CELL), GRID.height - 1);
      const node = (row * GRID.width + column).toString();
      return { ...values, changed: getToggledText(values.changed ?? "", node) };
    },
  },
  getSources: (values) => getMethod(PATH_METHODS, values).sources,
  getRun: (values) => {
    const map = getPathMap(values);
    const beamWidth = getNumberValue(values, "beam");
    const { getResult, note } = getMethod(PATH_METHODS, values);
    if (getResult === null) return getLowestCostsRun(map, note);
    return getSearchRun(map, { result: getResult(map, beamWidth), note, beamWidth });
  },
};
