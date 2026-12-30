import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import type { GamePage } from "@/web/pages/GamePage";
import { startGamePage } from "@/web/pages/startGamePage";
import { keepTimers } from "./keepTimers";
import { getPresent, type LibraryWorld } from "./world";

const PLAY_MS = 50;

/** A game that counts up to a goal and knows whether it was looked at since. */
interface GoalGame {
  count: number;
  goal: number;
  isLooked: boolean;
}

const getGoalPage = (goal: number): GamePage<GoalGame> => {
  let game: GoalGame = { count: 0, goal, isLooked: false };
  const step = (): void => {
    game = { ...game, count: game.count + 1, isLooked: false };
  };
  return {
    getSnapshot: () => game,
    getScene: () => ({
      size: { width: 2, height: 1 },
      sprites: [
        { url: "one.svg", at: { x: 0, y: 0 }, press: step },
        { url: "two.svg", at: { x: 1, y: 0 } },
      ],
    }),
    getTexts: ({ count, isLooked }) => ({
      count: `${String(count)}${isLooked ? " (looked)" : ""}`,
    }),
    getPictures: () => ({}),
    getStatus: ({ count }) => (count < game.goal ? "playing" : "won"),
    getMessage: ({ count }) => `${String(game.goal - count)} to go`,
    getOverlay: ({ count }) =>
      count < game.goal ? null : { text: "You did it", detail: `It took ${String(count)}` },
    buttons: {},
    questions: {
      look: () => {
        game = { ...game, isLooked: true };
        return `It says ${String(game.count)} of ${String(game.goal)}`;
      },
    },
    plays: {
      play: () => ({
        answer: "Watch me",
        ms: PLAY_MS,
        steps: Array.from({ length: game.goal - game.count }, () => step),
      }),
    },
    settings: {
      apply: (form) => {
        game = { count: 0, goal: form.getNumber("goal"), isLooked: false };
      },
    },
    keys: [],
  };
};

Given("the page of a game that counts to {int}", function (this: LibraryWorld, goal: number) {
  keepTimers(this);
  const board = {
    draw: (scene: NonNullable<LibraryWorld["scene"]>) => {
      this.scene = scene;
    },
  };
  startGamePage(getGoalPage(goal), board);
});

When("I press the board's picture", function (this: LibraryWorld) {
  const { sprites } = getPresent(this.scene, "what the board shows");
  getPresent(sprites.find(({ press }) => press !== undefined)?.press, "the press")();
});

When("I send the settings", function (this: LibraryWorld) {
  const { window } = getPresent(this.dom, "the HTML");
  const event = new window.Event("submit", { cancelable: true });
  getRequiredElement("settings", window.HTMLElement).dispatchEvent(event);
  assert.ok(event.defaultPrevented);
});

Then("the stage should have the status {string}", (status: string) => {
  assert.strictEqual(getRequiredElement("stage", HTMLElement).dataset.status, status);
});
