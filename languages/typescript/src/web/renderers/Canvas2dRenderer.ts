import { Circle, Polygon, type Rect } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { Canvas2dRendererOptions } from "./Canvas2dRendererOptions.js";
import type { CanvasPoint } from "./CanvasPoint.js";
import type { CanvasStroke } from "./CanvasStroke.js";
import type { CanvasTextStyle } from "./CanvasTextStyle.js";

const FULL_TURN = Math.PI * 2;

const DEFAULT_OPTIONS: Canvas2dRendererOptions = {
  selector: "canvas",
  element: null,
  stretchToFit: true,
  graphics: [],
  animate: false,
};

/** The options' canvas: its element, the one its selector matches, or a new one; throws a TypeError when the selector matches no canvas. */
const getCanvas = ({ element, selector }: Canvas2dRendererOptions): HTMLCanvasElement => {
  if (element !== undefined && element !== null) return element;
  if (selector === undefined || selector === "") return document.createElement("canvas");
  const match = document.querySelector(selector);
  if (!(match instanceof HTMLCanvasElement)) {
    throw new TypeError(`No canvas matches the selector "${selector}"`);
  }
  return match;
};

/** A path through the polygon's corners, closed back to the first. */
const getPolygonPath = (polygon: Polygon): Path2D => {
  const path = new Path2D();
  polygon.getCoordinates().forEach((point, index) => {
    if (index === 0) {
      path.moveTo(point.x, point.y);
    } else {
      path.lineTo(point.x, point.y);
    }
  });
  path.closePath();
  return path;
};

/** Draws circles and polygons on a canvas, once or on every animation frame. */
export class Canvas2dRenderer {
  public canvas: HTMLCanvasElement;
  public animate = false;
  private readonly context: CanvasRenderingContext2D;
  private readonly graphics: (Circle | Polygon)[];
  private readonly step: ((deltaTime?: number) => void) | undefined;

  constructor(config: Canvas2dRendererOptions = DEFAULT_OPTIONS) {
    const options = { ...DEFAULT_OPTIONS, ...config };
    this.canvas = getCanvas(options);
    this.context = getCanvasContext(this.canvas);
    this.graphics = options.graphics ?? [];
    this.animate = options.animate ?? false;
    this.step = options.step;

    if (options.stretchToFit === true) {
      this.resizeCanvas();
      window.addEventListener("resize", () => {
        this.resizeCanvas();
      });
    }

    this.startAnimation();
  }

  public addGraphic(graphic: Circle | Polygon): void {
    this.graphics.push(graphic);
  }

  public addGraphics(graphics: (Circle | Polygon)[]): void {
    graphics.forEach((graphic) => {
      this.addGraphic(graphic);
    });
  }

  private resizeCanvas(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.clear();
  }

  public clear(): void {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Erases the canvas, then draws every graphic in order. */
  public draw(): void {
    this.clear();
    this.graphics.forEach((graphic) => {
      if (graphic instanceof Circle) {
        this.drawCircle(graphic);
      } else if (graphic instanceof Polygon) {
        this.drawPath(getPolygonPath(graphic), graphic.color);
      }
    });
  }

  /** Fills `rectangle` with `color`. */
  public drawRectangle(rectangle: Rect, color: string): void {
    this.context.fillStyle = color;
    this.context.fillRect(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
  }

  /** Applies the circle's styles, then fills it when they set a fill and outlines it when they set a stroke or line width. */
  public drawCircle(circle: Circle): void {
    const { styles } = circle;
    Object.assign(this.context, styles);
    this.context.beginPath();
    this.context.arc(circle.x, circle.y, circle.radius, 0, FULL_TURN);
    if (styles.fillStyle !== undefined) {
      this.context.fill();
    }
    if (styles.strokeStyle !== undefined || styles.lineWidth !== undefined) {
      this.context.stroke();
    }
  }

  /** Draws a straight line from `from` to `to`, `lineWidth` 1 unless the stroke says otherwise. */
  public drawLine(
    from: CanvasPoint,
    to: CanvasPoint,
    { color, lineWidth = 1 }: CanvasStroke,
  ): void {
    this.context.strokeStyle = color;
    this.context.lineWidth = lineWidth;
    this.context.beginPath();
    this.context.moveTo(from.x, from.y);
    this.context.lineTo(to.x, to.y);
    this.context.stroke();
  }

  public drawPath(path: Path2D, color: string, lineWidth = 1): void {
    this.context.strokeStyle = color;
    this.context.lineWidth = lineWidth;
    this.context.stroke(path);
  }

  /** Writes `text` at `position` in a sans-serif font, 16px and black unless `style` says otherwise. */
  public drawText(
    text: string,
    position: CanvasPoint,
    { fontSize = "16px", color = "black" }: CanvasTextStyle = {},
  ): void {
    this.context.font = `${fontSize} sans-serif`;
    this.context.fillStyle = color;
    this.context.fillText(text, position.x, position.y);
  }

  /** Steps and draws on the next animation frame, and on every frame after while `animate` is on. */
  private startAnimation(): void {
    const animate = (timestamp: number): void => {
      this.step?.(timestamp);
      this.draw();
      if (this.animate) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }
}
