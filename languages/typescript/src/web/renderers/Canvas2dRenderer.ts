import { Circle, Polygon } from "../../core/index.js";
import { getCanvasContext } from "../dom-helpers/getCanvasContext.js";
import type { Canvas2dRendererOptions } from "./Canvas2dRendererOptions.js";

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
        this.drawCircle(graphic.x, graphic.y, graphic.radius, graphic.styles);
      } else if (graphic instanceof Polygon) {
        this.drawPath(getPolygonPath(graphic), graphic.color);
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/max-params -- published signature; takes a Rect in 2.0
  public drawRectangle(x: number, y: number, width: number, height: number, color: string): void {
    this.context.fillStyle = color;
    this.context.fillRect(x, y, width, height);
  }

  /** Applies `styles`, then fills the circle when they set a fill and outlines it when they set a stroke or line width. */
  // eslint-disable-next-line @typescript-eslint/max-params -- published signature; takes a Circle in 2.0
  public drawCircle(x: number, y: number, radius: number, styles: CanvasRenderingContext2D): void {
    // Callers pass only the styles they set, whatever the type says.
    const setStyles: Partial<CanvasRenderingContext2D> = styles;
    Object.assign(this.context, setStyles);
    this.context.beginPath();
    this.context.arc(x, y, radius, 0, FULL_TURN);
    if (setStyles.fillStyle !== undefined) {
      this.context.fill();
    }
    if (setStyles.strokeStyle !== undefined || setStyles.lineWidth !== undefined) {
      this.context.stroke();
    }
  }

  // eslint-disable-next-line @typescript-eslint/max-params -- published signature; takes two points in 2.0
  public drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    lineWidth = 1,
  ): void {
    this.context.strokeStyle = color;
    this.context.lineWidth = lineWidth;
    this.context.beginPath();
    this.context.moveTo(x1, y1);
    this.context.lineTo(x2, y2);
    this.context.stroke();
  }

  public drawPath(path: Path2D, color: string, lineWidth = 1): void {
    this.context.strokeStyle = color;
    this.context.lineWidth = lineWidth;
    this.context.stroke(path);
  }

  // eslint-disable-next-line @typescript-eslint/max-params -- published signature; takes an options object in 2.0
  public drawText(text: string, x: number, y: number, fontSize = "16px", color = "black"): void {
    this.context.font = `${fontSize} sans-serif`;
    this.context.fillStyle = color;
    this.context.fillText(text, x, y);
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
