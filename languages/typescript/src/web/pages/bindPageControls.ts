import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { bindDirectionInput } from "../input/bindDirectionInput.js";
import { bindPageLeave } from "../input/bindPageLeave.js";
import type { GamePage } from "./GamePage.js";
import { OVERLAY_IDS } from "./OVERLAY_IDS.js";
import type { PagePlay } from "./PagePlay.js";

const SETTINGS = "settings";

/** What a page does with what the player does. */
interface PageHands {
  /** Runs an action and shows the outcome. */
  readonly act: (action: () => void) => void;
  /** Asks a question and shows its answer. */
  readonly ask: (question: () => string) => void;
  /** Starts a play and shows what it says. */
  readonly play: (getPlay: () => PagePlay) => void;
}

/** Hands each of `bound` to `use` when the button it is named for is clicked. */
const bindButtons = <Bound>(
  bound: Readonly<Record<string, Bound>>,
  use: (bound: Bound) => void,
): void => {
  for (const [id, value] of Object.entries(bound)) {
    getRequiredElement(id, window.HTMLElement).addEventListener("click", () => {
      use(value);
    });
  }
};

const bindKeys = (keys: GamePage<never>["keys"], { act }: PageHands): void => {
  const presses = new Map(keys.map(({ code, press }) => [code, press]));
  window.addEventListener("keydown", (event) => {
    const press = presses.get(event.code);
    if (press === undefined) return;
    event.preventDefault();
    if (!event.repeat) act(press);
  });
};

const getSetting = (id: string): number =>
  getRequiredElement(id, window.HTMLInputElement).valueAsNumber;

const bindSettings = <Snapshot>(page: GamePage<Snapshot>, { act }: PageHands): void => {
  if (page.applySettings === undefined) return;
  getRequiredElement(SETTINGS, window.HTMLFormElement).addEventListener("submit", (event) => {
    event.preventDefault();
    act(() => page.applySettings?.(getSetting));
  });
};

/** Listens for everything the player may do on the page beside pressing the board. */
export const bindPageControls = <Snapshot>(page: GamePage<Snapshot>, hands: PageHands): void => {
  const { act } = hands;
  document.getElementById(OVERLAY_IDS.button)?.addEventListener("click", () => {
    act(() => page.getOverlay?.(page.getSnapshot())?.button?.press());
  });
  bindButtons(page.buttons, act);
  bindButtons(page.questions ?? {}, hands.ask);
  bindButtons(page.plays ?? {}, hands.play);
  bindSettings(page, hands);
  bindKeys(page.keys, hands);
  if (page.onDirection !== undefined) {
    bindDirectionInput(window, (direction) => {
      act(() => page.onDirection?.(direction));
    });
  }
  bindPageLeave(window, () => {
    act(() => page.onLeave?.(page.getSnapshot()));
  });
};
