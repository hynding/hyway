import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import type { GamePage } from "@/web/pages/GamePage";
import { getAddressNumbers } from "@/web/pages/getAddressNumbers";
import { startGamePage } from "@/web/pages/startGamePage";
import { type CountingGame, getPresent, type LibraryWorld } from "./world";

/** The page of a game that counts its ticks, `stepMs` apart, and starts over while it is paused. */
const getSteadyPage = (game: CountingGame, stepMs: number): GamePage<CountingGame> => ({
  getSnapshot: () => ({ ...game }),
  getScene: () => ({ size: { width: 1, height: 1 }, sprites: [] }),
  getTexts: ({ count }) => ({ count: String(count) }),
  getPictures: () => ({}),
  getOverlay: ({ status }) =>
    status === "playing" ? null : { text: status, hasGuide: status === "ready" },
  buttons: {},
  keys: [
    {
      code: "Space",
      canPress: ({ status }) => status === "playing",
      press: () => {
        game.status = "paused";
      },
    },
    {
      code: "Space",
      press: () => {
        game.status = "playing";
      },
    },
    {
      code: "Enter",
      canPress: ({ status }) => status === "paused",
      press: () => {
        game.count = 0;
      },
    },
  ],
  onDirection: (_direction, { status }) => {
    if (status === "ready") game.status = "playing";
  },
  clock: {
    stepMs,
    isRunning: ({ status }) => status === "playing",
    tick: () => {
      game.count++;
    },
  },
});

/** Starts the page of a game that is ready, on a board that tells `world` whenever it is drawn. */
const startPage = (
  { frames, heard }: LibraryWorld,
  getPage: (game: CountingGame) => GamePage<CountingGame>,
): void => {
  globalThis.cancelAnimationFrame = () => {
    frames.length = 0;
  };
  const board = {
    draw: () => {
      heard.push("draw");
    },
  };
  startGamePage(getPage({ status: "ready", count: 0 }), board);
};

/** Whether the browser still does what a key does by itself once the page has heard it. */
const isLeftToBrowser = (world: LibraryWorld, code: string): boolean => {
  const { window } = getPresent(world.dom, "the HTML");
  return window.dispatchEvent(new window.KeyboardEvent("keydown", { code, cancelable: true }));
};

Given(
  "the page of a game that keeps a steady pace of {int} ms",
  function (this: LibraryWorld, stepMs: number) {
    startPage(this, (game) => getSteadyPage(game, stepMs));
  },
);

Given(
  "the page of a game that takes its ticks of {int} ms together",
  function (this: LibraryWorld, stepMs: number) {
    startPage(this, (game) => ({
      ...getSteadyPage(game, stepMs),
      clock: {
        stepMs,
        isRunning: ({ status }) => status === "playing",
        tickTimes: (times) => {
          game.count += times;
          this.heard.push(`${String(times)} ticks`);
        },
      },
    }));
  },
);

When("the frame at {int} ms is shown", function (this: LibraryWorld, time: number) {
  getPresent(this.frames.shift(), "an animation frame")(time);
});

When(
  "I read the numbers {string} from the address {string}",
  function (this: LibraryWorld, names: string, address: string) {
    const numbers = getAddressNumbers(address, names.split(", "));
    this.text = Object.entries(numbers)
      .map(([name, value]) => `${name}=${String(value)}`)
      .join(", ");
  },
);

Then("the numbers read should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "the page should leave the key {string} to the browser",
  function (this: LibraryWorld, code: string) {
    assert.ok(isLeftToBrowser(this, code));
  },
);

Then(
  "the page should keep the key {string} from the browser",
  function (this: LibraryWorld, code: string) {
    assert.ok(!isLeftToBrowser(this, code));
  },
);

Then("the guide should be {word}", (expected: string) => {
  assert.strictEqual(
    getRequiredElement("overlay-guide", HTMLElement).hidden,
    expected === "hidden",
  );
});
