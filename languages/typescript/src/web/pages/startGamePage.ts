import type { Board } from "../boards/Board.js";
import type { BoardScene } from "../boards/BoardScene.js";
import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { bindPageControls } from "./bindPageControls.js";
import { createAnswerLine } from "./createAnswerLine.js";
import { createClock } from "./createClock.js";
import { createPlayer } from "./createPlayer.js";
import type { GamePage } from "./GamePage.js";
import { showOverlay } from "./showOverlay.js";
import { showPicture } from "./showPicture.js";
import { showText } from "./showText.js";

const STAGE = "stage";

type Act = (action: () => void) => void;

/** The scene with every press of a picture done through `act`; one with none is given back. */
const getPressedThrough = (scene: BoardScene, act: Act): BoardScene => {
  if (scene.sprites.every(({ press }) => press === undefined)) return scene;
  const sprites = scene.sprites.map((sprite) => {
    const { press } = sprite;
    if (press === undefined) return sprite;
    const pressThrough = (): void => {
      act(press);
    };
    return { ...sprite, press: pressThrough };
  });
  return { ...scene, sprites };
};

/** Shows what a page says of a snapshot beside the board and its answers. */
const showSnapshot = <Snapshot>(page: GamePage<Snapshot>, snapshot: Snapshot): void => {
  for (const [id, text] of Object.entries(page.getTexts(snapshot))) showText(id, text);
  for (const [id, url] of Object.entries(page.getPictures(snapshot))) showPicture(id, url);
  if (page.getOverlay !== undefined) showOverlay(page.getOverlay(snapshot));
  if (page.getStatus !== undefined) {
    getRequiredElement(STAGE, window.HTMLElement).dataset.status = page.getStatus(snapshot);
  }
};

/**
 * Starts a game's page on `board`: shows the game, wires its buttons, keys and settings, and runs
 * its clock. After each action the page and the board are drawn from one snapshot. An action never
 * holds the clock up: a tick that is due still comes when it was going to. Throws a TypeError
 * when an element that `page` names by its id is missing.
 */
export const startGamePage = <Snapshot>(page: GamePage<Snapshot>, board: Board): void => {
  const answers = createAnswerLine(page);

  const update = (): void => {
    const snapshot = page.getSnapshot();
    answers.show(snapshot);
    board.draw(getPressedThrough(page.getScene(snapshot), act));
    showSnapshot(page, snapshot);
    clock.schedule(page.clock?.getDelay(snapshot) ?? null);
  };
  const run: Act = (action) => {
    action();
    update();
  };
  const player = createPlayer(run);
  const clock = createClock(() => {
    run(() => page.clock?.tick());
  });
  const act: Act = (action) => {
    player.stop();
    run(action);
  };

  bindPageControls(page, {
    act,
    ask(question) {
      act(() => {
        answers.keep(question());
      });
    },
    play(getPlay) {
      const play = getPlay();
      act(() => {
        answers.keep(play.answer);
      });
      player.start(play);
    },
  });
  update();
};
