import assert from "assert";
import { Given, Then, When, type DataTable } from "@cucumber/cucumber";
import { Circle } from "@/core/math/geometry/shapes/Circle";
import { Polygon } from "@/core/math/geometry/shapes/Polygon";
import type { ShapeStyles } from "@/core/math/geometry/shapes/ShapeStyles";
import { Canvas } from "@/web/dom-helpers/canvas/Canvas";
import type { CanvasAsset } from "@/web/dom-helpers/canvas/CanvasAsset";
import { Canvas2dRenderer } from "@/web/renderers/Canvas2dRenderer";
import { getPresent, type LibraryWorld } from "./world";

/** A value as the drawing log writes it: a fake's label, or the value itself. */
const formatValue = (value: unknown): string => {
  if (typeof value === "object" && value !== null && "label" in value) {
    return String(value.label);
  }
  return typeof value === "number" || typeof value === "string" ? String(value) : typeof value;
};

/** A 2D context that writes every call and style change to `log` instead of drawing. */
const createRecordingContext = (log: string[]): CanvasRenderingContext2D =>
  new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...values: unknown[]) => {
          log.push(`${String(name)}(${values.map(formatValue).join(", ")})`);
        },
      set: (_target, name, value) => {
        log.push(`${String(name)} = ${formatValue(value)}`);
        return true;
      },
    },
  ) as CanvasRenderingContext2D;

/** An image that loads as soon as it gets a source. */
class LoadingImage {
  onload: (() => void) | null = null;
  label = "image";

  get src(): string {
    return this.label;
  }

  set src(source: string) {
    this.label = `image ${source}`;
    this.onload?.();
  }
}

/** A path that keeps its segments as SVG-like text. */
class RecordingPath {
  private readonly segments: string[] = [];

  get label(): string {
    return `path ${this.segments.join(" ")}`;
  }

  moveTo(x: number, y: number): void {
    this.segments.push(`M${String(x)},${String(y)}`);
  }

  lineTo(x: number, y: number): void {
    this.segments.push(`L${String(x)},${String(y)}`);
  }

  closePath(): void {
    this.segments.push("Z");
  }
}

/** Points written as `x,y` pairs separated by spaces. */
const parsePoints = (text: string): { x: number; y: number }[] =>
  text.split(" ").map((pair) => {
    const [x, y] = pair.split(",").map(Number);
    return { x: getPresent(x, "x"), y: getPresent(y, "y") };
  });

/** Canonical yes/no words in option tables. */
const parseYesNo = (word: string | undefined): boolean => word === "yes";

/** Runs `action`, keeping the error it throws. */
const attempt = (world: LibraryWorld, action: () => void): void => {
  world.error = undefined;
  try {
    action();
  } catch (error) {
    world.error = error;
  }
};

const createdRenderer = (world: LibraryWorld): Canvas2dRenderer =>
  getPresent(world.renderer, "the renderer");

/** The renderer's drawing methods, by canonical shape name. */
const DRAWINGS: Partial<Record<string, (renderer: Canvas2dRenderer, values: unknown[]) => void>> = {
  rectangle: (renderer, values) => {
    renderer.drawRectangle(...(values as Parameters<Canvas2dRenderer["drawRectangle"]>));
  },
  line: (renderer, values) => {
    renderer.drawLine(...(values as Parameters<Canvas2dRenderer["drawLine"]>));
  },
  text: (renderer, values) => {
    renderer.drawText(...(values as Parameters<Canvas2dRenderer["drawText"]>));
  },
};

Given("canvases record what they draw", function (this: LibraryWorld) {
  const window = getPresent(this.dom, "the HTML").window;
  const context = createRecordingContext(this.drawing);
  window.HTMLCanvasElement.prototype.getContext = (() =>
    context) as unknown as HTMLCanvasElement["getContext"];
  Object.assign(globalThis, {
    HTMLCanvasElement: window.HTMLCanvasElement,
    Image: LoadingImage,
    Path2D: RecordingPath,
    requestAnimationFrame: (callback: FrameRequestCallback) => this.frames.push(callback),
  });
});

Given(
  "a {int} by {int} canvas on {string}",
  function (this: LibraryWorld, width: number, height: number, selector: string) {
    this.canvas = new Canvas({ selector, parentSelector: "body", width, height, context: "2d" });
  },
);

Given(
  "the renderer draws a circle at {int},{int} with radius {int} and the styles",
  function (this: LibraryWorld, x: number, y: number, radius: number, table: DataTable) {
    const styles: ShapeStyles = table.rowsHash();
    this.graphics.push(new Circle({ x, y }, radius, styles));
  },
);

Given(
  "the renderer draws a polygon through {} in {string}",
  function (this: LibraryWorld, points: string, color: string) {
    this.graphics.push(new Polygon(parsePoints(points), color));
  },
);

When("I create a canvas with the options", function (this: LibraryWorld, table: DataTable) {
  const options = table.rowsHash();
  attempt(this, () => {
    this.canvas = new Canvas({
      selector: options.selector ?? "",
      parentSelector: options.parentSelector ?? "",
      width: Number(options.width),
      height: Number(options.height),
      context: options.context ?? "",
    });
  });
});

When("I create a canvas with no options", function (this: LibraryWorld) {
  this.canvas = new Canvas();
});

When("I render the assets", function (this: LibraryWorld, json: string) {
  const canvas = getPresent(this.canvas, "the canvas");
  attempt(this, () => {
    canvas.render(JSON.parse(json) as CanvasAsset[]);
  });
});

When("I create a renderer with the options", function (this: LibraryWorld, table: DataTable) {
  const options = table.rowsHash();
  attempt(this, () => {
    this.renderer = new Canvas2dRenderer({
      selector: options.selector ?? "",
      stretchToFit: parseYesNo(options.stretchToFit),
      animate: parseYesNo(options.animate),
      graphics: this.graphics,
      step: (timestamp) => this.stepTimes.push(getPresent(timestamp, "the timestamp")),
    });
  });
});

When("I add a polygon through {} to the renderer", function (this: LibraryWorld, points: string) {
  createdRenderer(this).addGraphics([new Polygon(parsePoints(points))]);
});

When("the next animation frame runs at {int} ms", function (this: LibraryWorld, time: number) {
  getPresent(this.frames.shift(), "an animation frame")(time);
});

When(
  "the window is resized to {int} by {int}",
  function (this: LibraryWorld, width: number, height: number) {
    const window = getPresent(this.dom, "the HTML").window;
    Object.defineProperties(window, {
      innerWidth: { value: width, configurable: true },
      innerHeight: { value: height, configurable: true },
    });
    window.dispatchEvent(new window.Event("resize"));
  },
);

When("the renderer draws", function (this: LibraryWorld, table: DataTable) {
  const renderer = createdRenderer(this);
  table.hashes().forEach(({ shape, arguments: values }) => {
    const draw = getPresent(DRAWINGS[shape ?? ""], `drawing a ${String(shape)}`);
    draw(renderer, JSON.parse(values ?? "[]") as unknown[]);
  });
});

Then("the canvas should have drawn", function (this: LibraryWorld, drawing: string) {
  assert.deepStrictEqual(
    this.drawing,
    drawing.split("\n").map((line) => line.trim()),
  );
});

Then(
  "the {string} canvas should be {int} by {int}",
  function (selector: string, width: number, height: number) {
    const canvas = document.querySelector(selector);
    assert.ok(canvas instanceof HTMLCanvasElement, `"${selector}" is not a canvas`);
    assert.deepStrictEqual([canvas.width, canvas.height], [width, height]);
  },
);

Then("the renderer should have stepped at {int} ms", function (this: LibraryWorld, time: number) {
  assert.deepStrictEqual(this.stepTimes, [time]);
});

Then("no animation frame should be waiting", function (this: LibraryWorld) {
  assert.strictEqual(this.frames.length, 0);
});

Then("an animation frame should be waiting", function (this: LibraryWorld) {
  assert.strictEqual(this.frames.length, 1);
});

Then("the renderer's canvas should not be in the page", function (this: LibraryWorld) {
  assert.strictEqual(createdRenderer(this).canvas.isConnected, false);
});
