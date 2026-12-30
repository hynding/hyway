import type { HywayFile } from "../../HywayFile.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayPage } from "../../HywayPage.js";
import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import { getFound } from "../getFound.js";
import { itemKinds } from "../itemKinds.js";
import type { HywayPageView } from "./HywayPageView.js";

const STATE = "$";
const OPTIONS = "*";

/** What a page with a state of its own cannot have yet, or null where it has none of it. */
const findUnfit = ({ clock, buttons, controls }: HywayPage): string | null => {
  if (clock !== null) return "ticks";
  const asking = [...buttons, ...controls].find(
    ({ answer, kept, played }) => answer !== null || kept !== null || played !== null,
  );
  return asking === undefined ? null : `a button "${asking.name}" that asks something`;
};

/** The page's transition that takes in what has played out. */
const getStep = ({ step }: HywayPage, items: readonly HywayItem[]): HywayItem => {
  if (step === "") {
    throw new RangeError('hyway cannot play out a page that has no "steps" to say what takes in');
  }
  return getFound(
    items.find(
      ({ phrase, kind, inputs }) =>
        phrase === step &&
        itemKinds.isStateful(kind) &&
        !itemKinds.isCreation(kind) &&
        inputs.length === 0,
    ),
    `a transition "${step}" of the page that takes nothing`,
  );
};

/**
 * The state a page has of its own (`## view ($)`), or null for one that has none. Throws a
 * RangeError when what starts it (`## new view (+)`) or its `steps` is missing, when the engine
 * reports no events to play out, and for a clock or a question beside it.
 */
export function getPageView(
  page: HywayPage,
  { items }: HywayFile,
  { reported }: HywayEnginePlan,
): HywayPageView | null {
  const state = items.find(({ kind }) => kind === STATE);
  if (state === undefined) {
    if (page.step === "") return null;
    throw new RangeError(`hyway cannot do "${page.step}" on a page with no state of its own`);
  }
  const unfit = findUnfit(page);
  if (unfit !== null) {
    throw new RangeError(`hyway cannot have ${unfit} on a page with a state of its own yet`);
  }
  return {
    fields: state.fields,
    start: getFound(
      items.find(({ kind }) => itemKinds.isCreation(kind)),
      `what starts the "${state.phrase}" of the page`,
    ),
    options: items.find(({ kind }) => kind === OPTIONS)?.fields ?? [],
    step: getStep(page, items),
    eventType: getFound(reported, "the events that the page plays out").phrase,
  };
}
