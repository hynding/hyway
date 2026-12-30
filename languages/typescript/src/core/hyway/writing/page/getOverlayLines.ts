import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPage } from "../../HywayPage.js";
import { findReference } from "../findReference.js";
import { getFound } from "../getFound.js";
import { getPictureUrl } from "../getPictureUrl.js";
import { typeNames } from "../typeNames.js";
import { getActionStatement } from "./getActionStatement.js";
import { getPageHands } from "./getPageHands.js";
import { getSnapshotType } from "./getSnapshotType.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Row = NonNullable<HywayPage["overlay"]>["rows"][number];

const CHOICE = "|";

/** Whether the guide shows, worked out before the choice is looked at; none for a page without one. */
const getGuideLines = ({ page: { guide }, expressions }: HywayPagePlan): string[] => {
  if (guide === null) return [];
  const shown =
    guide.guard === null
      ? "true"
      : expressions.getCondition(guide.guard.condition, guide.guard.word);
  return [`const hasGuide = ${shown};`];
};

/**
 * What leaves the board uncovered, whatever the choice says: while the overlay's guard does not
 * hold, and while the page plays something out.
 */
const getWaitingLines = ({ page: { overlay }, view, expressions }: HywayPagePlan): string[] => {
  const guard = overlay?.guard ?? null;
  const playing = view === null ? [] : ["if (snapshot.isPlaying) return null;"];
  if (guard === null) return playing;
  const opposite = guard.word === "when" ? "unless" : "when";
  return [...playing, `if (${expressions.getCondition(guard.condition, opposite)}) return null;`];
};

/** What a row covers the board with, as an object. */
const getCover = (plan: HywayPagePlan, { picture, text, detail, button }: Row): string => {
  const fields = [
    ...(picture === "" ? [] : [`url: "${getPictureUrl(picture)}"`]),
    `text: ${plan.expressions.getValue(text, "")}`,
    ...(plan.page.guide === null ? [] : ["hasGuide"]),
    ...(detail === null ? [] : [`detail: ${plan.expressions.getValue(detail, "")}`]),
    ...(button === null
      ? []
      : [
          `button: { label: ${JSON.stringify(button.name)}, press: () => { ${getActionStatement(plan, button.action)} } }`,
        ]),
  ];
  return `{ ${fields.join(", ")} }`;
};

/**
 * The function that gives what covers the board, by the words of the choice its table's first
 * column names; none for a page with no overlay. It takes the engine too where a row has a
 * button. Throws a RangeError when the engine shows no such choice, for a word that is not one of
 * its own, for a button that does what the engine cannot, and for a guide with no overlay.
 */
export function getOverlayLines(plan: HywayPagePlan): string[] {
  const { page, scope } = plan;
  if (page.overlay === null) {
    if (page.guide === null) return [];
    throw new RangeError("hyway cannot show a guide on a page with no overlay to show it in");
  }
  const { field, rows } = page.overlay;
  const type = findReference(scope, field)?.type ?? "";
  const item = scope.items.get(typeNames.getPresent(type));
  const choice = getFound(item?.kind === CHOICE ? item : null, `the choice "${field}" to cover by`);
  const cases = rows.map((row) => {
    const found = getFound(
      choice.fields.find(({ name }) => name === row.word),
      `"${row.word}" among the words of "${type}"`,
    );
    return `case "${toCamelCase(found.name)}": return ${getCover(plan, row)};`;
  });
  const uncovered = choice.fields.filter(({ name }) => rows.every(({ word }) => word !== name));
  const hasButton = rows.some(({ button }) => button !== null);
  const hands = hasButton ? `, ${getPageHands(plan).taken}` : "";
  const left = [
    ...uncovered.map(({ name }) => `case "${toCamelCase(name)}":`),
    ...(typeNames.isOptional(type) ? ["case null:"] : []),
  ];
  return [
    `/** What covers the board, by the ${field}. */`,
    `function getOverlay(snapshot: ${getSnapshotType(plan)}${hands}): PageOverlay | null {`,
    ...getWaitingLines(plan),
    ...getGuideLines(plan),
    `switch (snapshot.${toCamelCase(field)}) {`,
    ...cases,
    ...left,
    ...(left.length === 0 ? [] : ["return null;"]),
    "}",
    "}",
  ];
}
