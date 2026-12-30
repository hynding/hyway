import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import { parsePoints } from "./parsePoints";
import { parseSprite } from "./parseSprite";
import { getPresent, type LibraryWorld } from "./world";

/** How wide and high a board is shown on the scenario's page, in pixels. */
const SHOWN = { width: 600, height: 400 };

const showBoard = (id: string): HTMLElement => {
  const element = getRequiredElement(id, HTMLElement);
  const box = { left: 0, top: 0, ...SHOWN };
  return Object.assign(element, { getBoundingClientRect: () => box });
};

const sendPointer = (target: EventTarget, type: string, place: string): void => {
  const [point] = parsePoints(place);
  const { x, y } = getPresent(point, "the point");
  const options = { bubbles: true, cancelable: true, clientX: x, clientY: y };
  target.dispatchEvent(new window.MouseEvent(type, options));
};

/** A style's values at the start, half way and at the end. */
const formatStages = (values: readonly string[]): string => {
  const middle = Math.floor((values.length - 1) / 2);
  return [values[0], values[middle], values.at(-1)].join(" | ");
};

When(
  "I draw a {int} by {int} scene with {int} cell(s) around it",
  function (this: LibraryWorld, width: number, height: number, margin: number, table: DataTable) {
    const sprites = table.hashes().map((row) => parseSprite(this, row));
    getPresent(this.board, "the board").draw({ size: { width, height }, sprites, margin });
  },
);

When("I drag from {string} to {string} on the board {string}", (from, to, id: string) => {
  const board = showBoard(id);
  sendPointer(board, "pointerdown", from as string);
  sendPointer(window, "pointermove", to as string);
  sendPointer(window, "pointerup", to as string);
  sendPointer(board, "click", to as string);
});

Given("the frame at {int} ms has been drawn", function (this: LibraryWorld, time: number) {
  getPresent(this.frames.shift(), "an animation frame")(time);
});

Then(
  "the picture {string} should go through",
  function (this: LibraryWorld, url: string, stages: string) {
    const motion = this.motions.findLast(({ text }) => text.startsWith(`${url}: `));
    const { keyframes, timing } = getPresent(motion, `the motion of "${url}"`);
    const { duration, delay = 0, iterations = 1 } = timing;
    const styles = Object.entries(keyframes).map(
      ([name, values]) => `${name}: ${formatStages(values)}`,
    );
    const times = iterations === Infinity ? "for ever" : `after ${String(delay)} ms`;
    assert.strictEqual([...styles, `${String(duration)} ms ${times}`].join("\n"), stages);
  },
);

Then("the board {string} should have the shape {string}", (id: string, shape: string) => {
  const { style } = getRequiredElement(id, HTMLElement);
  assert.strictEqual(style.getPropertyValue("--board-shape"), shape);
});

Then("the page should leave touches of the board {string} alone", (id: string) => {
  assert.strictEqual(getRequiredElement(id, HTMLElement).style.touchAction, "none");
});

Then("the picture {string} should have the opacity {string}", (url: string, opacity: string) => {
  const image = document.querySelector<HTMLElement>(`#board > [src="${url}"]`);
  assert.strictEqual(image?.style.opacity, opacity);
});
