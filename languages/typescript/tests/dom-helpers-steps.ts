import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { JSDOM } from "jsdom";
import { getCanvasContext } from "@/web/dom-helpers/getCanvasContext";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import { getPresent, type LibraryWorld } from "./world";

/** The window that "Given the following HTML" built for this scenario. */
const scenarioWindow = (world: LibraryWorld): JSDOM["window"] =>
  getPresent(world.dom, "the HTML").window;

/** Canonical element type words in steps, mapped to the DOM classes of the scenario's window. */
const elementType = (world: LibraryWorld, name: string): abstract new () => Element => {
  const types: Partial<Record<string, abstract new () => Element>> = {
    canvas: scenarioWindow(world).HTMLCanvasElement,
    paragraph: scenarioWindow(world).HTMLParagraphElement,
  };
  const type = types[name];
  if (type === undefined) throw new Error(`unknown element type "${name}"`);
  return type;
};

const canvasById = (world: LibraryWorld, id: string): HTMLCanvasElement =>
  getRequiredElement(id, scenarioWindow(world).HTMLCanvasElement, document);

/** Runs `action`, keeping its result or the error it throws. */
const attempt = (world: LibraryWorld, action: () => unknown): void => {
  world.result = undefined;
  world.error = undefined;
  try {
    world.result = action();
  } catch (error) {
    world.error = error;
  }
};

Given("the {string} canvas can draw in 2D", function (this: LibraryWorld, id: string) {
  const context = { canvas: canvasById(this, id) };
  this.context = context;
  canvasById(this, id).getContext = (() => context) as unknown as HTMLCanvasElement["getContext"];
});

Given("the {string} canvas cannot draw in 2D", function (this: LibraryWorld, id: string) {
  canvasById(this, id).getContext = () => null;
});

When(
  "I get the required {string} element as a {string}",
  function (this: LibraryWorld, id: string, type: string) {
    attempt(this, () => getRequiredElement(id, elementType(this, type), document));
  },
);

When("I get the 2D context of the {string} canvas", function (this: LibraryWorld, id: string) {
  attempt(this, () => getCanvasContext(canvasById(this, id)));
});

Then("I should get the element with the id {string}", function (this: LibraryWorld, id: string) {
  assert.strictEqual(this.error, undefined);
  assert.strictEqual(this.result, document.getElementById(id));
});

Then("I should get that canvas's 2D context", function (this: LibraryWorld) {
  assert.strictEqual(this.error, undefined);
  assert.strictEqual(this.result, this.context);
});

Then("it should fail with the message: {}", function (this: LibraryWorld, message: string) {
  assert.ok(this.error instanceof TypeError, "expected a TypeError");
  assert.strictEqual(this.error.message, message);
});
