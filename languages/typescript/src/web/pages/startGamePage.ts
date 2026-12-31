import type { Direction, Vector } from "../../core/index.js";
import type { Board } from "../boards/Board.js";
import type { BoardScene } from "../boards/BoardScene.js";
import type { BoardSprite } from "../boards/BoardSprite.js";
import { getRequiredElement } from "../dom-helpers/getRequiredElement.js";
import { bindPageControls } from "./bindPageControls.js";
import { createAnswerLine } from "./createAnswerLine.js";
import { createPageClock } from "./createPageClock.js";
import { createPlayer } from "./createPlayer.js";
import { createStepper } from "./createStepper.js";
import type { GamePage } from "./GamePage.js";
import { showOverlay } from "./showOverlay.js";
import { showPicture } from "./showPicture.js";
import { showText } from "./showText.js";

const STAGE = "stage";

type Act = (action: () => void) => void;

/** A picture with its press and its swipe done through `act`. */
const getActing = (sprite: BoardSprite, act: Act): BoardSprite => {
  const { press, swipe } = sprite;
  const acting = {
    ...(press && {
      press: () => {
        act(press);
      },
    }),
    ...(swipe && {
      swipe: (direction: Direction) => {
        act(() => {
          swipe(direction);
        });
      },
    }),
  };
  return press === undefined && swipe === undefined ? sprite : { ...sprite, ...acting };
};

/** The scene with all that the player does to it and its pictures done through `act`. */
const getActedThrough = (scene: BoardScene, act: Act): BoardScene => {
  const { point } = scene;
  return {
    ...scene,
    sprites: scene.sprites.map((sprite) => getActing(sprite, act)),
    ...(point && {
      point: (at: Vector) => {
        act(() => {
          point(at);
        });
      },
    }),
  };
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
    const scene = page.getScene(snapshot);
    board.draw(getActedThrough(scene, act));
    showSnapshot(page, snapshot);
    followGame(snapshot);
    followScene(snapshot, scene);
  };
  const run: Act = (action) => {
    action();
    update();
  };
  const player = createPlayer(run);
  const followGame = createPageClock(page.clock, run);
  const followScene = createStepper(page.steps, run);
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
