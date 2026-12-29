import type { Board } from "../boards/Board.js";
import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { bindDirectionInput } from "../input/bindDirectionInput.js";
import { bindPageLeave } from "../input/bindPageLeave.js";
import type { GamePage } from "./GamePage.js";
import type { PageOverlay } from "./PageOverlay.js";

const OVERLAY = "overlay";
const OVERLAY_ICON = "overlay-icon";
const OVERLAY_TEXT = "overlay-text";

/** Shows a text; one that is already there is left alone. */
const showText = (id: string, text: string): void => {
  const element = getRequiredElement(id, window.HTMLElement);
  if (element.textContent !== text) element.textContent = text;
};

/** Shows a picture; one that is already there is not loaded again. */
const showPicture = (id: string, url: string): void => {
  const image = getRequiredElement(id, window.HTMLImageElement);
  if (image.getAttribute("src") !== url) image.src = url;
};

const showOverlay = (overlay: PageOverlay | null): void => {
  getRequiredElement(OVERLAY, window.HTMLElement).hidden = overlay === null;
  if (overlay === null) return;
  showPicture(OVERLAY_ICON, overlay.url);
  showText(OVERLAY_TEXT, overlay.text);
};

/** Listens for the page's buttons and keys; `act` runs what they do and shows the outcome. */
const bindControls = <Snapshot>(
  page: GamePage<Snapshot>,
  act: (action: () => void) => void,
): void => {
  for (const [id, action] of Object.entries(page.buttons)) {
    getRequiredElement(id, window.HTMLElement).addEventListener("click", () => {
      act(action);
    });
  }
  const keys = new Map(page.keys.map(({ code, press }) => [code, press]));
  window.addEventListener("keydown", (event) => {
    const action = keys.get(event.code);
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) act(action);
  });
  if (page.onDirection !== undefined) {
    bindDirectionInput(window, (direction) => {
      act(() => page.onDirection?.(direction));
    });
  }
  bindPageLeave(window, () => {
    act(() => page.onLeave?.(page.getSnapshot()));
  });
};

/**
 * Starts a game's page on `board`: shows the game, wires its buttons and keys, and runs its
 * clock. After each action the page and the board are drawn from one snapshot. An action never
 * holds the clock up: a tick that is due still comes when it was going to. Throws a TypeError
 * when an element that `page` names by its id is missing.
 */
export const startGamePage = <Snapshot>(page: GamePage<Snapshot>, board: Board): void => {
  let timer: number | null = null;

  const update = (): void => {
    const snapshot = page.getSnapshot();
    board.draw(page.getScene(snapshot));
    for (const [id, text] of Object.entries(page.getTexts(snapshot))) showText(id, text);
    for (const [id, url] of Object.entries(page.getPictures(snapshot))) showPicture(id, url);
    if (page.getOverlay !== undefined) showOverlay(page.getOverlay(snapshot));
    schedule(page.clock?.getDelay(snapshot) ?? null);
  };
  const act = (action: () => void): void => {
    action();
    update();
  };
  const schedule = (delay: number | null): void => {
    if (delay === null) {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
      return;
    }
    timer ??= window.setTimeout(() => {
      timer = null;
      act(() => page.clock?.tick());
    }, delay);
  };

  bindControls(page, act);
  update();
};
