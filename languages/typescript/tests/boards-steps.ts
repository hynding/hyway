import assert from "assert";
import { After, type DataTable, Given, Then, When } from "@cucumber/cucumber";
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

/** What a picture does on the board, by the words of the `motion` column. */
const MOTIONS: Readonly<Record<string, Partial<BoardSprite>>> = {
  "pops in": { isPoppingIn: true },
  "drops in": { isDroppingIn: true },
  "fades out": { isFadingOut: true },
  shakes: { isShaking: true },
  glows: { isGlowing: true },
};

/**
 * Reads `2x3`, `2x3 centred` or `2x3 standing`, a picture's size in cells, or `2` for one that is as
 * high as wide.
 */
const parseSize = (text: string): Partial<BoardSprite> => {
  const [measures = "", place] = text.split(" ");
  const [width = 1, height] = measures.split("x").map(Number);
  const size = height === undefined ? width : { width, height };
  return { size, isCentred: place === "centred", isStanding: place === "standing" };
};

/** Reads `1 of 3`, which part of a picture shows, the first being 0. */
const parseFrame = (text: string): Partial<BoardSprite> => {
  const [index = 0, count = 1] = text.split(" of ").map(Number);
  return { frame: { index, count } };
};

/** Reads `hue=120 mark=!`, what fills a picture's blanks. */
const parseBlanks = (text: string): Partial<BoardSprite> => {
  const blanks = text.split(" ").map((blank): [string, string] => {
    const [name = "", value = ""] = blank.split("=");
    return [name, value];
  });
  return { blanks: Object.fromEntries(blanks) };
};

/** What a row's cells say of a sprite, by their columns; a cell left empty says nothing. */
const COLUMNS: Readonly<
  Record<string, (cell: string, world: LibraryWorld) => Partial<BoardSprite>>
> = {
  turn: (cell) => ({ turn: Number(cell) }),
  id: (cell) => ({ id: cell }),
  name: (cell) => ({ name: cell }),
  pressed: (cell, world) => ({ press: () => world.heard.push(cell) }),
  size: parseSize,
  frame: parseFrame,
  scrolled: (cell) => ({ scrolledBy: Number(cell) }),
  blanks: parseBlanks,
  motion: (cell) => MOTIONS[cell] ?? {},
};

const parseSprite = (world: LibraryWorld, row: Record<string, string>): BoardSprite => {
  const { at = "", picture = "", ...cells } = row;
  const said = Object.entries(cells)
    .filter(([, cell]) => cell !== "")
    .map(([column, cell]) => COLUMNS[column]?.(cell, world));
  const place = { url: picture, at: getPresent(parsePoints(at)[0], "the point") };
  return Object.assign(place, ...said) as BoardSprite;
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

When(
  "I draw a 4 by 2 scene of the moment {string}",
  function (this: LibraryWorld, moment: string, table: DataTable) {
    for (const motion of this.motions) motion.isNew = false;
    drawScene(this, { size: { width: 4, height: 2 }, getSlideMs: () => 1, moment }, table);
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
