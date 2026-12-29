import { getAllSentences } from "../getAllSentences.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether a press of a picture on the board does something. */
export const hasPressedPicture = ({ file }: HywayPagePlan): boolean =>
  getAllSentences(file.board).some(
    (sentence) => sentence.kind === "draw" && sentence.pressed !== null,
  );
