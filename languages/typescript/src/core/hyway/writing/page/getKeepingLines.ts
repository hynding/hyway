import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The statements at the start of `getPage` that keep things; none for a page that keeps nothing. */
export function getKeepingLines({ kept }: HywayPagePlan): string[] {
  if (kept === null) return [];
  const report =
    kept.eventType === ""
      ? ["const report: Report = () => { kept = NOTHING_KEPT; };"]
      : [
          "const report: Report = (events) => {",
          "// An action that reports nothing changed nothing, so what is kept still holds.",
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
