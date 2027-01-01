import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import type { Lab } from "../../lab/Lab.ts";
import { COLOUR_METHODS } from "./COLOUR_METHODS.ts";
import { SCENE, SETTINGS } from "./constants.ts";

/** Colours a map by logic alone. */
export const colourLab: Lab = {
  id: "colours",
  title: "Colour a map",
  section: "Reasoning and planning",
  summary:
    "No two states of Australia that share a border may have the same colour. That is put into clauses, such as “SA is not blue or NT is not blue”, and the rest is logic. The dots above a state are the colours still open to it.",
  size: SCENE,
  settings: [getMethodSetting(COLOUR_METHODS, "search"), ...SETTINGS],
  getSources: (values) => getMethod(COLOUR_METHODS, values).sources,
  getRun: (values) => getMethod(COLOUR_METHODS, values).getRun(getNumberValue(values, "colours")),
};
