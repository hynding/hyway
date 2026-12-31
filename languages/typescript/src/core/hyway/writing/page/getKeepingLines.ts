import type { HywayPagePlan } from "./HywayPagePlan.js";
import { isGoingOn } from "./isGoingOn.js";

/** The statements at the start of `getPage` that keep things; none for a page that keeps nothing. */
export function getKeepingLines(plan: HywayPagePlan): string[] {
  const { kept } = plan;
  if (kept === null) return [];
  const reason = isGoingOn(plan)
    ? "// The game goes on by itself: what is kept holds until something else happens."
    : "// An action that reports nothing changed nothing, so what is kept still holds.";
  const report =
    kept.eventType === ""
      ? ["const report: Report = () => { kept = NOTHING_KEPT; };"]
      : [
          "const report: Report = (events) => {",
          reason,
          "if (events === undefined) kept = NOTHING_KEPT;",
          "else if (events.length > 0) kept = { ...NOTHING_KEPT, events };",
          "};",
        ];
  return [
    "let kept = NOTHING_KEPT;",
    "const getView = (): View => ({ ...engine.snapshot(), ...kept });",
    ...report,
  ];
}
