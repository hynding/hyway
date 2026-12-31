import assert from "assert";
import { After, type DataTable, Given, Then, When } from "@cucumber/cucumber";
import type { BoardScene } from "@/web/boards/BoardScene";
import { createCanvasBoard } from "@/web/boards/createCanvasBoard";
import { createElementBoard } from "@/web/boards/createElementBoard";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import { parseSprite } from "./parseSprite";
import { getPresent, type LibraryWorld } from "./world";

const STYLES = ["left", "top", "width", "height", "transform"] as const;

const scenarioWindow = (world: LibraryWorld) => getPresent(world.dom, "the HTML").window;

const canvasById = (world: LibraryWorld, id: string): HTMLCanvasElement =>
  getRequiredElement(id, scenarioWindow(world).HTMLCanvasElement);

/** The board's pictures, those that are buttons included. */
const boardImages = (): HTMLImageElement[] => [
  ...document.querySelectorAll<HTMLImageElement>("#board > *"),
];

const FILLED_START = "data:image/svg+xml,";

/** How large every picture's file is, in pixels. */
const FILE_SIZE = { width: 120, height: 40 };

/** Where an image comes from; one with its blanks filled shows what it reads. */
const getSource = (image: HTMLElement): string => {
  const [, background] = /^url\("?(.*?)"?\)$/.exec(image.style.backgroundImage) ?? [];
  const url = background ?? image.getAttribute("src") ?? "";
  return url.startsWith(FILLED_START) ? decodeURIComponent(url.slice(FILLED_START.length)) : url;
};

const drawScene = (
  world: LibraryWorld,
  scene: Omit<BoardScene, "sprites">,
  table: DataTable,
): void => {
  const board = getPresent(world.board, "the board");
  board.draw({ ...scene, sprites: table.hashes().map((row) => parseSprite(world, row)) });
};

/** An animation's keyframes and timing, a line of its own: `tile.svg left 0% to 25%, 100 ms`. */
const formatMotion = (
  image: HTMLImageElement,
  keyframes: Readonly<Record<string, readonly string[]>>,
  { duration, delay }: KeyframeAnimationOptions,
): string => {
  const values = Object.entries(keyframes).map(([name, ends]) => `${name} ${ends.join(" to ")}`);
  const wait = delay === undefined ? "" : ` after ${String(delay)} ms`;
  return `${getSource(image)}: ${values.join(", ")} in ${String(duration)} ms${wait}`;
};

/**
 * Has a canvas that a picture is copied to go by that picture in the drawing log, and by where the
 * picture lies in it when that is not its corner: `copy of tube.svg from 0.5,0`.
 */
const nameCopy = (canvas: HTMLCanvasElement): void => {
  const drawImage = (image: { readonly label: string }, ...numbers: number[]): void => {
    // Where to and how large come last, after the part of the image when only a part is drawn.
    const [x, y] = numbers.slice(-4);
    const inset = x === 0 && y === 0 ? "" : ` from ${String(x)},${String(y)}`;
    Object.assign(canvas, { label: `copy of ${image.label}${inset}` });
  };
  Object.assign(canvas, { getContext: () => ({ drawImage }) });
};

/** Lets what waits on a file that was read at once go on. */
const settle = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

/** What `fetch` was before a scenario's own took its place. */
const realFetch = globalThis.fetch;

After(() => {
  globalThis.fetch = realFetch;
});

Given("the page reads the scenario's files", function (this: LibraryWorld) {
  globalThis.fetch = ((path: string) => {
    this.heard.push(`read ${path}`);
    return Promise.resolve(new Response(getPresent(this.files.get(path), path)));
  }) as typeof fetch;
});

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
        return getSource(this);
      },
    },
    naturalWidth: { value: FILE_SIZE.width },
    naturalHeight: { value: FILE_SIZE.height },
  });
  const { document: page } = scenarioWindow(this);
  const createElement = page.createElement.bind(page);
  page.createElement = (name: string) => {
    const element = createElement(name);
    if (name === "img") this.pictures.push(element as HTMLImageElement);
    if (name === "canvas") nameCopy(element as HTMLCanvasElement);
    return element;
  };
});

Given("motions are recorded", function (this: LibraryWorld) {
  const { motions } = this;
  Object.assign(scenarioWindow(this).HTMLElement.prototype, {
    animate(
      this: HTMLImageElement,
      keyframes: Record<string, string[]>,
      timing: KeyframeAnimationOptions,
    ) {
      const motion = {
        text: formatMotion(this, keyframes, timing),
        keyframes,
        timing,
        events: new EventTarget(),
        isCancelled: false,
        isNew: true,
      };
      motions.push(motion);
      return Object.assign(motion.events, {
        currentTime: 0,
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

When(
  "I draw a 4 by 2 scene of the moment {string}",
  function (this: LibraryWorld, moment: string, table: DataTable) {
    for (const motion of this.motions) motion.isNew = false;
    drawScene(this, { size: { width: 4, height: 2 }, getSlideMs: () => 1, moment }, table);
  },
);

When(
  "the motion of the picture {string} has gone on for {int} ms",
  function (this: LibraryWorld, url: string, ms: number) {
    const motion = this.motions.findLast(({ text }) => text.startsWith(`${url}: `));
    Object.assign(getPresent(motion, `the motion of "${url}"`).events, { currentTime: ms });
  },
);

Then(
  "the motion of the picture {string} should go on from {int} ms",
  function (this: LibraryWorld, url: string, ms: number) {
    const motion = this.motions.findLast(({ text }) => text.startsWith(`${url}: `));
    const { events, isNew } = getPresent(motion, `the motion of "${url}"`);
    assert.ok(isNew);
    assert.strictEqual((events as Animation).currentTime, ms);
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

When("the files have been read", settle);

When("I press the picture {string}", (url: string) => {
  const image = boardImages().find((shown) => getSource(shown) === url);
  getPresent(image, `the picture "${url}"`).click();
});

Given(
  "the {string} canvas is shown {int} by {int}",
  function (this: LibraryWorld, id: string, width: number, height: number) {
    const box = { left: 0, top: 0, width, height };
    Object.assign(canvasById(this, id), { getBoundingClientRect: () => box });
  },
);

When(
  "I click the {string} canvas at {int},{int}",
  function (this: LibraryWorld, id: string, clientX: number, clientY: number) {
    const window = scenarioWindow(this);
    canvasById(this, id).dispatchEvent(new window.MouseEvent("click", { clientX, clientY }));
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
    picture: getSource(image),
    ...Object.fromEntries(STYLES.map((name) => [name, image.style[name]])),
  }));
  assert.deepStrictEqual(shown, table.hashes());
});

Then("the board's backgrounds should be", (table: DataTable) => {
  const shown = boardImages().map((image) => ({
    picture: getSource(image),
    size: image.style.backgroundSize,
    place: image.style.backgroundPosition,
  }));
  assert.deepStrictEqual(shown, table.hashes());
});

Then("what reaches over the board's edges should be cut off", () => {
  assert.strictEqual(getRequiredElement("board", HTMLElement).style.overflow, "hidden");
});

Then("the pictures should lie in the order {string}", (order: string) => {
  assert.strictEqual(boardImages().map(getSource).join(", "), order);
});

Then("the board's pictures should be", (table: DataTable) => {
  const shown = boardImages().map((image) => ({
    picture: getSource(image),
    is: image.localName === "input" ? "button" : "image",
    name: image.alt,
  }));
  assert.deepStrictEqual(shown, table.hashes());
});

Then("a press should go through the pictures {string}", (pictures: string) => {
  const passing = boardImages().filter(({ style }) => style.pointerEvents === "none");
  assert.strictEqual(passing.map(getSource).join(", "), pictures);
});

Then("the page should have heard {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.heard.join(", "), expected);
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
