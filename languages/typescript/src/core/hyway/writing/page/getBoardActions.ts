import type { HywayAction } from "../../HywayAction.js";
import { getAllSentences } from "../getAllSentences.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What the player does by pointing at the board, or by pressing or swiping a picture there. */
export const getBoardActions = ({ file, page }: HywayPagePlan): HywayAction[] => {
  const drawn = getAllSentences(file.board).flatMap((sentence) =>
    sentence.kind === "draw" ? [sentence.pressed, sentence.swiped] : [],
  );
  return [page.pointing?.action ?? null, ...drawn].filter((action) => action !== null);
};
