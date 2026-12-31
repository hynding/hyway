import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { bindDirectionInput } from "../input/bindDirectionInput.js";
import { bindHeldArrows } from "../input/bindHeldArrows.js";
import { bindPageLeave } from "../input/bindPageLeave.js";
import { bindPageSettings } from "./bindPageSettings.js";
import type { GamePage } from "./GamePage.js";
import { isTypedIn } from "./isTypedIn.js";
import { OVERLAY_IDS } from "./OVERLAY_IDS.js";
import type { PagePlay } from "./PagePlay.js";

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

const bindKeys = <Snapshot>(page: GamePage<Snapshot>, { act }: PageHands): void => {
  window.addEventListener("keydown", (event) => {
    if (isTypedIn(event)) return;
    const pressed = page.keys.find(
      ({ code, canPress }) => code === event.code && canPress?.(page.getSnapshot()) !== false,
    );
    if (pressed === undefined) return;
    event.preventDefault();
    if (!event.repeat) act(pressed.press);
  });
};

const bindDirections = <Snapshot>(page: GamePage<Snapshot>, { act }: PageHands): void => {
  if (page.onDirection === undefined) return;
  bindDirectionInput(
    window,
    (direction) => {
      act(() => page.onDirection?.(direction, page.getSnapshot()));
    },
    {
      isIgnored: (event) =>
        event.type === "keydown" ? isTypedIn(event) : page.isBoardSwiped === true,
    },
  );
};

const bindArrows = <Snapshot>(page: GamePage<Snapshot>, { act }: PageHands): void => {
  if (page.onHeldArrows === undefined) return;
  bindHeldArrows(
    window,
    (held) => {
      act(() => page.onHeldArrows?.(held, page.getSnapshot()));
    },
    isTypedIn,
  );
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
  if (page.settings !== undefined) bindPageSettings(page.settings, act);
  bindKeys(page, hands);
  bindDirections(page, hands);
  bindArrows(page, hands);
  bindPageLeave(window, () => {
    act(() => page.onLeave?.(page.getSnapshot()));
  });
};
