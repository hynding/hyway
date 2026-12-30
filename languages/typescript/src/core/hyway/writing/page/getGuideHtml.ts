import type { HywayPage } from "../../HywayPage.js";
import { getPictureUrl } from "../getPictureUrl.js";
import { getSizedPicture } from "../getSizedPicture.js";
import { getEscapedHtml } from "./getEscapedHtml.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Card = NonNullable<HywayPage["guide"]>["cards"][number];

/** A very tall picture shows only its bottom, at most this many times its width. */
const TALLEST = 3;
const PERCENT = 100;
/** How many decimals of a percentage are written; the browser rounds to the pixel. */
const PLACES = 100;

const getPercent = (share: number): string =>
  `${String(Math.round(share * PERCENT * PLACES) / PLACES)}%`;

/** The first frame of a card's picture, as the styles of the element that shows it. */
const getPictureStyle = ({ scope }: HywayPagePlan, name: string): string => {
  const { width, height, frames } = getSizedPicture(scope, name);
  const [wide, high] = [Number(width), Number(height)];
  const shown = Math.min(high, wide * TALLEST);
  return [
    `aspect-ratio: ${width} / ${String(shown)}`,
    `background: url(${getPictureUrl(name)}) 0 100% / ${getPercent(frames)} ${getPercent(high / shown)} no-repeat`,
  ].join("; ");
};

const getCardLines = (plan: HywayPagePlan, { picture, key, text }: Card): string[] => [
  "<li>",
  `<div class="guide-picture" style="${getPictureStyle(plan, picture)}"></div>`,
  `<kbd>${getEscapedHtml(key)}</kbd>`,
  `<span>${getEscapedHtml(text)}</span>`,
  "</li>",
];

/**
 * The cards of a page's guide, in the overlay; none for a page without one. Throws a RangeError
 * for a card with a picture that `## Pictures` does not have, since its size is not known.
 */
export function getGuideHtml(plan: HywayPagePlan): string[] {
  const { guide } = plan.page;
  if (guide === null) return [];
  return [
    '<ul id="overlay-guide" class="guide" hidden>',
    ...guide.cards.flatMap((card) => getCardLines(plan, card)),
    "</ul>",
  ];
}
