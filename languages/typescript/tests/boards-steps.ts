import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import type { BoardScene } from "@/web/boards/BoardScene";
import type { BoardSprite } from "@/web/boards/BoardSprite";
import { createCanvasBoard } from "@/web/boards/createCanvasBoard";
import { createElementBoard } from "@/web/boards/createElementBoard";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import { parsePoints } from "./parsePoints";
import { getPresent, type LibraryWorld } from "./world";

const STYLES = ["left", "top", "width", "height", "transform"] as const;

const scenarioWindow = (world: LibraryWorld) => getPresent(world.dom, "the HTML").window;

const canvasById = (world: LibraryWorld, id: string): HTMLCanvasElement =>
  getRequiredElement(id, scenarioWindow(world).HTMLCanvasElement);

const boardImages = (): HTMLImageElement[] => [
  ...document.querySelectorAll<HTMLImageElement>("#board > img"),
];

const parseSprite = (row: Record<string, string>): BoardSprite => {
  const [at] = parsePoints(row.at ?? "");
  const { picture = "", turn = "", id = "", motion = "" } = row;
  return {
    url: picture,
    at: getPresent(at, "the point"),
    ...(turn === "" ? {} : { turn: Number(turn) }),
    ...(id === "" ? {} : { id }),
    ...(motion.includes("pops in") ? { isPoppingIn: true } : {}),
    ...(motion.includes("fades out") ? { isFadingOut: true } : {}),
  };
};

const drawScene = (
  world: LibraryWorld,
  scene: Omit<BoardScene, "sprites">,
  table: DataTable,
): void => {
  const board = getPresent(world.board, "the board");
  board.draw({ ...scene, sprites: table.hashes().map(parseSprite) });
};

/** An animation's keyframes and timing, a line of its own: `tile.svg left 0% to 25%, 100 ms`. */
const formatMotion = (
  image: HTMLImageElement,
  keyframes: Readonly<Record<string, readonly string[]>>,
  { duration, delay }: KeyframeAnimationOptions,
): string => {
  const values = Object.entries(keyframes).map(([name, ends]) => `${name} ${ends.join(" to ")}`);
  const wait = delay === undefined ? "" : ` after ${String(delay)} ms`;
  return `${image.getAttribute("src") ?? ""}: ${values.join(", ")} in ${String(duration)} ms${wait}`;
};

Given("pictures load at once", function (this: LibraryWorld) {
  const { loadingPictures } = this;
  Object.defineProperties(scenarioWindow(this).HTMLImageElement.prototype, {
    complete: {
      get(this: HTMLImageElement) {
        return !loadingPictures.has(this.getAttribute("src") ?? "");
      },
    },
    label: {
      get(this: HTMLImageElement) {
        return this.getAttribute("src");
      },
    },
  });
  const { document: page } = scenarioWindow(this);
  const createElement = page.createElement.bind(page);
  page.createElement = (name: string) => {
    const element = createElement(name);
    if (name === "img") this.pictures.push(element as HTMLImageElement);
    return element;
  };
});

Given("motions are recorded", function (this: LibraryWorld) {
  const { motions } = this;
  Object.assign(scenarioWindow(this).HTMLImageElement.prototype, {
    animate(
      this: HTMLImageElement,
      keyframes: Record<string, string[]>,
      timing: KeyframeAnimationOptions,
    ) {
      const motion = {
        text: formatMotion(this, keyframes, timing),
        events: new EventTarget(),
        isCancelled: false,
        isNew: true,
      };
      motions.push(motion);
      return Object.assign(motion.events, {
        cancel: () => {
          motion.isCancelled = true;
        },
      });
    },
  });
});

Given("the picture {string} is still loading", function (this: LibraryWorld, url: string) {
  this.loadingPictures.add(url);
});

Given("an element board in {string}", function (this: LibraryWorld, id: string) {
  this.board = createElementBoard(getRequiredElement(id, HTMLElement));
});

Given("a canvas board in {string}", function (this: LibraryWorld, id: string) {
  this.board = createCanvasBoard(canvasById(this, id));
});

Given(
  "the {string} canvas is {int} pixels wide on the page",
  function (this: LibraryWorld, id: string, width: number) {
    Object.defineProperty(canvasById(this, id), "clientWidth", { value: width });
  },
);

When(
  "I draw a {int} by {int} scene",
  function (this: LibraryWorld, width: number, height: number, table: DataTable) {
    drawScene(this, { size: { width, height } }, table);
  },
);

When(
  "I draw a {int} by {int} scene that slides at {int} ms a cell",
  function (this: LibraryWorld, width: number, height: number, ms: number, table: DataTable) {
    const getSlideMs = (cells: number): number => cells * ms;
    for (const motion of this.motions) motion.isNew = false;
    drawScene(this, { size: { width, height }, getSlideMs }, table);
  },
);

When("the motion of the picture {string} ends", function (this: LibraryWorld, url: string) {
  const motion = this.motions.find(({ text }) => text.startsWith(`${url}: `));
  getPresent(motion, `the motion of "${url}"`).events.dispatchEvent(new Event("finish"));
});

When(
  "I count the changes while I draw a {int} by {int} scene",
  function (this: LibraryWorld, width: number, height: number, table: DataTable) {
    const observer = new (scenarioWindow(this).MutationObserver)(() => undefined);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    drawScene(this, { size: { width, height } }, table);
    const changed = observer
      .takeRecords()
      .map(({ target }) => (target as Element).getAttribute("src"))
      .filter((url) => url !== null);
    observer.disconnect();
    this.items = [...new Set(changed)];
  },
);

When("the picture {string} arrives", function (this: LibraryWorld, url: string) {
  this.loadingPictures.delete(url);
  const picture = this.pictures.find((image) => image.getAttribute("src") === url);
  const window = scenarioWindow(this);
  getPresent(picture, `the picture "${url}"`).dispatchEvent(new window.Event("load"));
});

Then("the board should show", (table: DataTable) => {
  const shown = boardImages().map((image) => ({
    picture: image.getAttribute("src"),
    ...Object.fromEntries(STYLES.map((name) => [name, image.style[name]])),
  }));
  assert.deepStrictEqual(shown, table.hashes());
});

Then("the pictures should lie in the order {string}", (order: string) => {
  assert.strictEqual(
    boardImages()
      .map((image) => image.getAttribute("src"))
      .join(", "),
    order,
  );
});

Then("nothing should move", function (this: LibraryWorld) {
  assert.ok(this.motions.every(({ isNew }) => !isNew));
});

Then("the pictures should move", function (this: LibraryWorld, lines: string) {
  const latest = this.motions.filter(({ isNew }) => isNew);
  assert.strictEqual(latest.map(({ text }) => text).join("\n"), lines);
});

Then(
  "the motion of the picture {string} should be cut short",
  function (this: LibraryWorld, url: string) {
    const motion = this.motions.find(({ text }) => text.startsWith(`${url}: `));
    assert.ok(getPresent(motion, `the motion of "${url}"`).isCancelled);
  },
);

Then(
  "the frame at {int} ms should draw",
  function (this: LibraryWorld, time: number, drawing: string) {
    this.drawing.length = 0;
    getPresent(this.frames.shift(), "an animation frame")(time);
    assert.strictEqual(this.drawing.join("\n"), drawing);
  },
);

Then("the board should be shaped {string}", function (shape: string) {
  assert.strictEqual(getRequiredElement("board", HTMLElement).style.aspectRatio, shape);
});

Then("the board should have made {int} images", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.pictures.length, count);
});

Then("only the picture {string} should have changed", function (this: LibraryWorld, url: string) {
  assert.deepStrictEqual(this.items, [url]);
});
