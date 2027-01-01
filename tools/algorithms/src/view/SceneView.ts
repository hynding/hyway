import { type Direction, DIRECTION_DELTAS, type Vector } from "hyway/core";
import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import { NodeRenderer } from "hyway/web/renderers/NodeRenderer";
import type { Frame } from "../lab/Frame.ts";
import type { Lab } from "../lab/Lab.ts";
import { getMarkTemplate } from "./getMarkTemplate.ts";

const ARROWS: Readonly<Record<string, Direction>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};
const PRESSING_KEYS = ["Enter", " "];
const POINTER_RADIUS = 9;

const getLimited = (value: number, highest: number): number =>
  Math.min(Math.max(value, 0), highest);

/** Draws the frames of labs, and tells where a scene is pressed, by pointer or by keys. */
export class SceneView {
  private readonly renderer = new NodeRenderer();
  private readonly container: HTMLElement;
  private readonly onPress: (place: Vector) => void;
  private lab: Lab | null = null;
  /** Where the keys would press, once they have moved there. */
  private pointer: Vector | null = null;

  constructor(container: HTMLElement, onPress: (place: Vector) => void) {
    this.container = container;
    this.onPress = onPress;
    container.addEventListener("click", (event) => {
      this.pressPointed(event);
    });
    container.addEventListener("keydown", (event) => {
      this.takeKey(event);
    });
  }

  /** Gets ready for the frames of a lab. */
  setLab(lab: Lab): void {
    this.lab = lab;
    this.pointer = null;
    const isPressable = lab.pressing !== undefined;
    this.container.className = isPressable ? "lab-scene lab-scene--pressable" : "lab-scene";
    if (isPressable) this.container.tabIndex = 0;
    else this.container.removeAttribute("tabindex");
  }

  show({ note, marks }: Frame): void {
    if (this.lab === null) return;
    const { width, height } = this.lab.size;
    const attributes = { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": note };
    const drawn = marks.map(getMarkTemplate);
    this.container.replaceChildren(
      this.renderer.render(["svg", attributes, drawn, this.getPointerTemplate()]),
    );
  }

  private getPointerTemplate(): NodeTemplate | null {
    if (this.pointer === null) return null;
    const { x, y } = this.pointer;
    return ["circle", { className: "lab-pointer", cx: x, cy: y, r: POINTER_RADIUS }];
  }

  private pressPointed({ clientX, clientY }: MouseEvent): void {
    const svg = this.container.querySelector("svg");
    const matrix = svg?.getScreenCTM();
    if (!matrix || this.lab?.pressing === undefined) return;
    this.onPress(new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()));
  }

  private takeKey(event: KeyboardEvent): void {
    if (this.lab?.pressing === undefined) return;
    const direction = ARROWS[event.key];
    if (direction !== undefined) {
      event.preventDefault();
      this.movePointer(direction, this.lab);
    } else if (PRESSING_KEYS.includes(event.key) && this.pointer !== null) {
      event.preventDefault();
      this.onPress(this.pointer);
    }
  }

  private movePointer(direction: Direction, { size, pressing }: Lab): void {
    const { x, y } = this.pointer ?? { x: size.width / 2, y: size.height / 2 };
    const delta = DIRECTION_DELTAS[direction];
    const reach = pressing?.reach ?? 0;
    this.pointer = {
      x: getLimited(x + delta.x * reach, size.width),
      y: getLimited(y + delta.y * reach, size.height),
    };
    const pointer = this.getPointerTemplate();
    this.container.querySelector(".lab-pointer")?.remove();
    if (pointer === null) return;
    // Rendered inside an svg, so that it is made in the svg's namespace.
    const drawn = this.renderer.render(["svg", pointer]).firstChild;
    if (drawn !== null) this.container.querySelector("svg")?.append(drawn);
  }
}
