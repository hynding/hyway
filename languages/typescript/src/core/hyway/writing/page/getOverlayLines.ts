import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { findReference } from "../findReference.js";
import { getFound } from "../getFound.js";
import { getPictureUrl } from "../getPictureUrl.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

const CHOICE = "|";

/**
 * The constant that holds what covers the board, by the words of the choice its first column
 * names; none for a page with no overlay. Throws a RangeError when the engine shows no such
 * choice, and for a word that is not one of its own.
 */
export function getOverlayLines({ page, scope, expressions }: HywayPagePlan): string[] {
  if (page.overlay === null) return [];
  const { field, rows } = page.overlay;
  const type = findReference(scope, field)?.type ?? "";
  const item = scope.items.get(type);
  const choice = getFound(item?.kind === CHOICE ? item : null, `the choice "${field}" to cover by`);
  const lines = rows.map(({ word, picture, text }) => {
    const found = getFound(
      choice.fields.find(({ name }) => name === word),
      `"${word}" among the words of "${type}"`,
    );
    const shown = `{ url: "${getPictureUrl(picture)}", text: ${JSON.stringify(text)} }`;
    return `  ${toCamelCase(found.name)}: ${shown},`;
  });
  return [
    `/** What covers the board, by the ${field}. */`,
    `const OVERLAYS: Partial<Record<${expressions.getTypeName(type)}, PageOverlay>> = {`,
    ...lines,
    "};",
  ];
}
