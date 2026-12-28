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
  const sprite = { url: row.picture ?? "", at: getPresent(at, "the point") };
  return row.turn === "" ? sprite : { ...sprite, turn: Number(row.turn) };
};

const drawScene = (world: LibraryWorld, size: BoardScene["size"], table: DataTable): void => {
  const board = getPresent(world.board, "the board");
  board.draw({ size, sprites: table.hashes().map(parseSprite) });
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
    drawScene(this, { width, height }, table);
  },
);

When(
  "I count the changes while I draw a {int} by {int} scene",
  function (this: LibraryWorld, width: number, height: number, table: DataTable) {
    const observer = new (scenarioWindow(this).MutationObserver)(() => undefined);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    drawScene(this, { width, height }, table);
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

Then("the board should be shaped {string}", function (shape: string) {
  assert.strictEqual(getRequiredElement("board", HTMLElement).style.aspectRatio, shape);
});

Then("the board should have made {int} images", function (this: LibraryWorld, count: number) {
  assert.strictEqual(this.pictures.length, count);
});

Then("only the picture {string} should have changed", function (this: LibraryWorld, url: string) {
  assert.deepStrictEqual(this.items, [url]);
});
