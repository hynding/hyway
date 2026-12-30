import { getAllSentences } from "../getAllSentences.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether a swipe from a picture on the board does something. */
export const hasSwipedPicture = ({ file }: HywayPagePlan): boolean =>
  getAllSentences(file.board).some(
    (sentence) => sentence.kind === "draw" && sentence.swiped !== null,
  );
