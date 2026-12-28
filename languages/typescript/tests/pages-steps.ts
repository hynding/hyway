import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import type { GamePage } from "@/web/pages/GamePage";
import { startGamePage } from "@/web/pages/startGamePage";
import { type CountingGame, getPresent, type LibraryWorld } from "./world";

const OVERLAYS = {
  ready: { url: "icon-play.svg", text: "Press an arrow key" },
  paused: { url: "icon-pause.svg", text: "Paused" },
  playing: null,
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
    getOverlay: ({ status }) => OVERLAYS[status],
    buttons: { pause: togglePause },
    keys: [{ code: "Space", press: togglePause }],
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

/** Has the scenario's window keep its timers for the scenario to run. */
const keepTimers = (world: LibraryWorld): void => {
  const { window } = getPresent(world.dom, "the HTML");
  const { timers } = world;
  Object.assign(window, {
    setTimeout: (run: () => void, delay: number) => timers.push({ run, delay, isDue: true }),
    clearTimeout: (id: number) => {
      const timer = timers[id - 1];
      if (timer !== undefined) timer.isDue = false;
    },
  });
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

When("I press the key {string}", function (this: LibraryWorld, name: string) {
  sendKey(this, name);
});

When("I hold the key {string} down", function (this: LibraryWorld, name: string) {
  sendKey(this, name);
  sendKey(this, name, { repeat: true });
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
