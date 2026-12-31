import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import type { Vector } from "@/core/math/geometry/Vector";
import type { BoardScene } from "@/web/boards/BoardScene";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import type { GamePage } from "@/web/pages/GamePage";
import { startGamePage } from "@/web/pages/startGamePage";
import { keepTimers } from "./keepTimers";
import { parsePoints } from "./parsePoints";
import { type CountingGame, getPresent, type LibraryWorld } from "./world";

/** What covers the board of the game; `playOn` is what the paused game's button does. */
const getOverlay = (
  { status }: CountingGame,
  playOn: () => void,
): ReturnType<NonNullable<GamePage<CountingGame>["getOverlay"]>> => {
  if (status === "playing") return null;
  if (status === "ready") return { url: "icon-play.svg", text: "Press an arrow key" };
  return { url: "icon-pause.svg", text: "Paused", button: { label: "Play on", press: playOn } };
};

/** The page of a game that counts its ticks. */
const getCountingPage = (game: CountingGame, delay: number): GamePage<CountingGame> => {
  const togglePause = (): void => {
    game.status = game.status === "playing" ? "paused" : "playing";
  };
  return {
    getSnapshot: () => ({ ...game }),
    getScene: () => ({ size: { width: 1, height: 1 }, sprites: [] }),
    getTexts: ({ count }) => ({ count: String(count) }),
    getPictures: ({ status }) => ({
      "pause-icon": status === "paused" ? "icon-play.svg" : "icon-pause.svg",
    }),
    getOverlay: (snapshot) => getOverlay(snapshot, togglePause),
    buttons: { pause: togglePause },
    questions: { hint: () => `Look at ${String(game.count)}` },
    keys: [
      { code: "Space", press: togglePause },
      { code: "KeyN", press: () => undefined },
    ],
    onDirection: () => {
      game.status = "playing";
    },
    clock: {
      getDelay: ({ status }) => (status === "playing" ? delay : null),
      tick: () => {
        game.count++;
      },
    },
    onLeave: ({ status }) => {
      if (status === "playing") togglePause();
    },
  };
};

const getDueTimers = (world: LibraryWorld) => world.timers.filter(({ isDue }) => isDue);

const sendKey = (world: LibraryWorld, name: string, more: { repeat?: boolean } = {}): void => {
  const { window } = getPresent(world.dom, "the HTML");
  window.dispatchEvent(new window.KeyboardEvent("keydown", { key: name, code: name, ...more }));
};

Given(
  "the page of a game that ticks every {int} ms while it is played",
  function (this: LibraryWorld, delay: number) {
    keepTimers(this);
    const board = {
      draw: () => {
        this.heard.push("draw");
      },
    };
    startGamePage(getCountingPage({ status: "ready", count: 0 }, delay), board);
  },
);

/** The page of a game that shows the last way it was steered or place it was sent to. */
const getSteeredPage = (): GamePage<string> => {
  let said = "";
  const say = (word: string, { x, y }: Vector): void => {
    said = `${word} ${String(x)},${String(y)}`;
  };
  return {
    getSnapshot: () => said,
    getScene: () => ({
      size: { width: 1, height: 1 },
      sprites: [],
      point: (at) => {
        say("go to", at);
      },
    }),
    getTexts: (count) => ({ count }),
    getPictures: () => ({}),
    buttons: {},
    keys: [],
    onHeldArrows: (held) => {
      say("steer", held);
    },
  };
};

Given("the page of a game that shows where it is steered", function (this: LibraryWorld) {
  const draw = (scene: BoardScene): void => {
    this.scene = scene;
  };
  startGamePage(getSteeredPage(), { draw });
});

When("the player points at {string} on the page's board", function (this: LibraryWorld, place) {
  const [at] = parsePoints(place as string);
  const { point } = getPresent(this.scene, "the scene");
  getPresent(point, "what pointing does")(getPresent(at, "the place"));
});

When("I press the key {string}", function (this: LibraryWorld, name: string) {
  sendKey(this, name);
});

When("I hold the key {string} down", function (this: LibraryWorld, name: string) {
  sendKey(this, name);
  sendKey(this, name, { repeat: true });
});

/** Sends a touch at a height of the page, as it starts or ends. */
const sendTouch = (world: LibraryWorld, type: "touchstart" | "touchend", clientY: number): void => {
  const { window } = getPresent(world.dom, "the HTML");
  const touch = Object.assign(new window.Event(type), {
    changedTouches: [{ clientX: 0, clientY }],
  });
  window.dispatchEvent(touch);
};

When("I swipe {int} pixels down", function (this: LibraryWorld, far: number) {
  sendTouch(this, "touchstart", 0);
  sendTouch(this, "touchend", far);
});

When("I swipe {int} pixels down and the page scrolls", function (this: LibraryWorld, far: number) {
  sendTouch(this, "touchstart", 0);
  Object.assign(getPresent(this.dom, "the HTML").window, { scrollY: far });
  sendTouch(this, "touchend", far);
});

When("I click the button {string}", (id: string) => {
  getRequiredElement(id, HTMLElement).click();
});

When("the tick comes", function (this: LibraryWorld) {
  const timer = getPresent(getDueTimers(this)[0], "the tick");
  timer.isDue = false;
  timer.run();
});

Given("I count the pictures loaded", function (this: LibraryWorld) {
  const { window } = getPresent(this.dom, "the HTML");
  const { heard } = this;
  Object.defineProperty(window.HTMLImageElement.prototype, "src", {
    set: () => {
      heard.push("load");
    },
  });
});

Then("{int} pictures should have been loaded", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.heard.filter((name) => name === "load").length, count);
});

Then("the page should show", (table: DataTable) => {
  const shown = table.hashes().map(({ element = "" }) => {
    const found = getRequiredElement(element, HTMLElement);
    return { element, shows: found.getAttribute("src") ?? found.textContent };
  });
  assert.deepStrictEqual(shown, table.hashes());
});

Then("the overlay should be {word}", (expected: string) => {
  assert.strictEqual(getRequiredElement("overlay", HTMLElement).hidden, expected === "hidden");
});

Then("the overlay's button should be {word}", (expected: string) => {
  const { hidden } = getRequiredElement("overlay-button", HTMLElement);
  assert.strictEqual(hidden, expected === "hidden");
});

Then(
  "the board should have been drawn {int} time(s)",
  function (this: LibraryWorld, times: number) {
    assert.strictEqual(this.heard.filter((name) => name === "draw").length, times);
  },
);

Then("no tick should be due", function (this: LibraryWorld) {
  assert.deepStrictEqual(getDueTimers(this), []);
});

Then("a tick should be due in {int} ms", function (this: LibraryWorld, delay: number) {
  assert.deepStrictEqual(
    getDueTimers(this).map((timer) => timer.delay),
    [delay],
  );
});

Then("{int} tick(s) should have been scheduled", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.timers.length, count);
});
