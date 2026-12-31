import type { HywayAction } from "../../HywayAction.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** What the buttons of what covers the board do. */
export const getOverlayActions = ({ page }: HywayPagePlan): HywayAction[] =>
  (page.overlay?.rows ?? []).flatMap(({ button }) => (button === null ? [] : [button.action]));
