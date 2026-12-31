import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import type { HywayLook } from "../../HywayLook.js";
import { hasPressedPicture } from "../page/hasPressedPicture.js";
import type { HywayPagePlan } from "../page/HywayPagePlan.js";
import { isAnsweringBelow } from "../page/isAnsweringBelow.js";
import { BASE_STYLES } from "./BASE_STYLES.js";
import { findLookColour } from "./findLookColour.js";
import { getLayoutStyles } from "./getLayoutStyles.js";
import { getLookDeclarations } from "./getLookDeclarations.js";
import { getLookSelector } from "./getLookSelector.js";

type Part = HywayLook["parts"][number];

const PAGE = "page";
/** What `page` says of the column its parts lie in, not of what is behind them. */
const COLUMN = ".game";
const OF_COLUMN = /(?:wide|inside)$/;

/** The styles of the parts this page has. */
const getBase = (plan: HywayPagePlan): string[] => {
  const { page } = plan;
  const isAnswering = page.buttons.some(({ answer }) => answer !== null);
  const parts: Readonly<Record<keyof typeof BASE_STYLES, boolean>> = {
    page: true,
    buttons: page.buttons.length > 0,
    answer: isAnswering && !isAnsweringBelow(plan),
    message: isAnsweringBelow(plan),
    controls: page.controls.length > 0,
    settings: page.settings.length > 0,
    help: page.help !== "",
    pressed: hasPressedPicture(plan),
    overlay: page.overlay !== null,
    pointing: page.pointing !== null && page.overlay !== null,
    guide: page.guide !== null,
  };
  return (Object.keys(BASE_STYLES) as (keyof typeof BASE_STYLES)[])
    .filter((part) => parts[part])
    .map((part) => BASE_STYLES[part]);
};

const getColours = (look: HywayLook): string[] => {
  if (look.colours.length === 0) return [];
  const lines = look.colours.map(({ name, value }) => {
    const colour = findLookColour({ colours: [] }, value);
    if (colour === null) throw new RangeError(`hyway cannot read the colour "${name}: ${value}"`);
    return `--${toHyphenated(name)}: ${colour};`;
  });
  return [`:root { ${lines.join(" ")} }`];
};

const getRule = (look: HywayLook, selector: string, phrases: readonly string[]): string[] => {
  if (phrases.length === 0) return [];
  const declarations = phrases.map((phrase) => getLookDeclarations(look, phrase));
  return [`${selector} { ${declarations.join(" ")} }`];
};

const getPartRules = (look: HywayLook, { name, state, says }: Part): string[] => {
  const selector = getLookSelector(name, state);
  if (name !== PAGE) return getRule(look, selector, says);
  const [own, column] = [false, true].map((isColumn) =>
    says.filter((phrase) => OF_COLUMN.test(phrase) === isColumn),
  );
  return [...getRule(look, selector, own ?? []), ...getRule(look, COLUMN, column ?? [])];
};

/**
 * The styles of a game's page: what every page with such parts looks like, how its `layout` puts
 * them, and what its look says of each. Throws a RangeError for a layout, part, state, phrase or
 * colour that is none.
 */
export function getPageStyles(plan: HywayPagePlan, look: HywayLook): string {
  const layout = getLayoutStyles(plan.page, look.layout);
  return [
    ...getColours(look),
    ...getBase(plan),
    ...(layout === "" ? [] : [layout]),
    ...look.parts.flatMap((part) => getPartRules(look, part)),
    "",
  ].join("\n");
}
