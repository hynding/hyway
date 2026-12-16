import type { CanvasAsset } from "./CanvasAsset.js";
import type { CanvasConfig } from "./CanvasConfig.js";
import { drawCanvasAsset } from "./drawCanvasAsset.js";

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 600;

const DEFAULT_CONFIG: CanvasConfig = {
  parentSelector: "body",
  selector: "canvas",
  width: DEFAULT_WIDTH,
  height: DEFAULT_HEIGHT,
  context: "2d",
};

/** The element `selector` matches; throws a TypeError when none does. */
const findElement = (selector: string): Element => {
  const element = document.querySelector(selector);
  if (element === null) {
    throw new TypeError(`No element matches the selector "${selector}"`);
  }
  return element;
};

/** The canvas element `selector` matches; throws a TypeError when it is missing or not a canvas. */
const findCanvas = (selector: string): HTMLCanvasElement => {
  const element = findElement(selector);
  if (!(element instanceof HTMLCanvasElement)) {
    throw new TypeError(`The element "${selector}" is not a canvas`);
  }
  return element;
};

/** The configured canvas: the one `selector` matches, or a new one added to `parentSelector`. */
const getCanvasElement = ({ selector, parentSelector }: CanvasConfig): HTMLCanvasElement => {
  if (selector !== "") {
    return findCanvas(selector);
  }
  if (parentSelector === "") {
    throw new TypeError("Canvas could not be created");
  }
  const canvas = document.createElement("canvas");
  findElement(parentSelector).append(canvas);
  return canvas;
};

/** The canvas's context of the configured kind; throws a TypeError unless it is a 2D context. */
const getContext = (canvas: HTMLCanvasElement, kind: string): CanvasRenderingContext2D => {
  const context = kind === "2d" ? canvas.getContext("2d") : null;
  if (context === null) {
    throw new TypeError("Canvas context could not be created");
  }
  return context;
};

/** A sized canvas element and its 2D context, drawing lists of assets. */
export class Canvas {
  public container: HTMLCanvasElement;
  public context: CanvasRenderingContext2D;

  constructor(config: CanvasConfig = DEFAULT_CONFIG) {
    this.container = getCanvasElement(config);
    this.container.width = config.width;
    this.container.height = config.height;
    this.context = getContext(this.container, config.context);
  }

  /** Erases the whole canvas. */
  clear(): void {
    this.context.clearRect(0, 0, this.container.width, this.container.height);
  }

  /** Erases the canvas, then draws `assets` in order. */
  render(assets: readonly CanvasAsset[]): void {
    this.clear();
    assets.forEach((asset) => {
      drawCanvasAsset(this.context, asset);
    });
  }
}
