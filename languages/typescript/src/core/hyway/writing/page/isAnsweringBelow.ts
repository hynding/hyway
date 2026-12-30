import type { HywayPagePlan } from "./HywayPagePlan.js";

/** Whether the page answers in a line under the board, which a page with a message has. */
export const isAnsweringBelow = ({ page }: HywayPagePlan): boolean =>
  page.message !== null || page.controls.some(({ answer }) => answer !== null);
