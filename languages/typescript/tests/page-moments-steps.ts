import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { BoardSprite } from "@/web/boards/BoardSprite";
import type { GamePage } from "@/web/pages/GamePage";
import { startGamePage } from "@/web/pages/startGamePage";
import { keepTimers } from "./keepTimers";
import { parseDirection } from "./parseDirection";
import { getPresent, type LibraryWorld } from "./world";

/** A game that plays its moments back, the first of them until it is left behind. */
interface MomentsGame {
  readonly moments: readonly string[];
  readonly looks: number;
}

/** A picture that slides while there is something to play, and hears a swipe. */
const getPiece = (
  { moments }: MomentsGame,
  swipe: NonNullable<BoardSprite["swipe"]>,
): BoardSprite => ({
  url: "piece.svg",
  at: { x: 0, y: 0 },
  motions: [moments.length > 0 && { kind: "sliding", to: { x: 1, y: 0 } }],
  swipe,
});

const getMomentsPage = (): GamePage<MomentsGame> => {
  let game: MomentsGame = { moments: [], looks: 0 };
  return {
    getSnapshot: () => game,
    getScene: (played) => ({
      size: { width: 2, height: 1 },
      sprites: [
        getPiece(played, (direction) => {
          game = { ...game, moments: [`${direction} swap`, `${direction} drop`] };
        }),
      ],
      moment: played.moments,
    }),
    getTexts: ({ moments, looks }) => ({
      moment: moments[0] ?? "still",
      looks: String(looks),
    }),
    getPictures: () => ({}),
    buttons: {
      look: () => {
        game = { ...game, looks: game.looks + 1 };
      },
      stop: () => {
        game = { ...game, moments: [] };
      },
    },
    keys: [],
    onDirection: (direction) => {
      game = { ...game, moments: [`${direction} by key`] };
    },
    isBoardSwiped: true,
    steps: {
      isPlaying: ({ moments }) => moments.length > 0,
      next: () => {
        game = { ...game, moments: game.moments.slice(1) };
      },
    },
  };
};

Given("the page of a game that plays its moments", function (this: LibraryWorld) {
  keepTimers(this);
  Object.assign(globalThis, {
    requestAnimationFrame: (callback: FrameRequestCallback) => this.frames.push(callback),
    cancelAnimationFrame: (id: number) => {
      this.frames[id - 1] = () => undefined;
    },
  });
  const board = {
    draw: (scene: NonNullable<LibraryWorld["scene"]>) => {
      this.scene = scene;
    },
  };
  startGamePage(getMomentsPage(), board);
});

When("I swipe the board's picture {string}", function (this: LibraryWorld, word: string) {
  const { sprites } = getPresent(this.scene, "what the board shows");
  getPresent(sprites[0]?.swipe, "the swipe")(parseDirection(word));
});

When("the scene's first frame is shown", function (this: LibraryWorld) {
  for (const frame of this.frames.splice(0)) frame(0);
});

Then("{int} frame(s) should be waited for", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.frames.length, count);
});
