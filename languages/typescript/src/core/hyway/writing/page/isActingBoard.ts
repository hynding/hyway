import { hasPressedPicture } from "./hasPressedPicture.js";
import { hasSwipedPicture } from "./hasSwipedPicture.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether what the player does on the board, or to a picture there, does something. */
export const isActingBoard = (plan: HywayPagePlan): boolean =>
  plan.page.pointing !== null || hasPressedPicture(plan) || hasSwipedPicture(plan);
