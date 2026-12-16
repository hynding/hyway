import assert from "assert";
import { Given, Then, When, world } from "@cucumber/cucumber";
import type { JSDOM } from "jsdom";
import { getCanvasContext } from "@/web/dom-helpers/getCanvasContext";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";

/** The window that "Given the following HTML" built for this scenario. */
const scenarioWindow = (): JSDOM["window"] => (world as unknown as { dom: JSDOM }).dom.window;

/** Canonical element type words in steps, mapped to the DOM classes of the scenario's window. */
const elementType = (name: string): abstract new () => Element => {
  const types: Partial<Record<string, abstract new () => Element>> = {
    canvas: scenarioWindow().HTMLCanvasElement,
    paragraph: scenarioWindow().HTMLParagraphElement,
  };
  const type = types[name];
  if (type === undefined) throw new Error(`unknown element type "${name}"`);
  return type;
};

const canvasById = (id: string): HTMLCanvasElement =>
  getRequiredElement(id, scenarioWindow().HTMLCanvasElement, document);

/** Runs `action`, keeping its result or the error it throws. */
const attempt = (action: () => unknown): void => {
  world.result = undefined;
  world.error = undefined;
  try {
    world.result = action();
  } catch (error) {
    world.error = error;
  }
};

Given("the {string} canvas can draw in 2D", (id: string) => {
  const context = { canvas: canvasById(id) };
  world.context = context;
  canvasById(id).getContext = (() => context) as unknown as HTMLCanvasElement["getContext"];
});

Given("the {string} canvas cannot draw in 2D", (id: string) => {
  canvasById(id).getContext = () => null;
});

When("I get the required {string} element as a {string}", (id: string, type: string) => {
  attempt(() => getRequiredElement(id, elementType(type), document));
});

When("I get the 2D context of the {string} canvas", (id: string) => {
  attempt(() => getCanvasContext(canvasById(id)));
});

Then("I should get the element with the id {string}", (id: string) => {
  assert.strictEqual(world.error, undefined);
  assert.strictEqual(world.result, document.getElementById(id));
});

Then("I should get that canvas's 2D context", () => {
  assert.strictEqual(world.error, undefined);
  assert.strictEqual(world.result, world.context);
});

Then("it should fail with the message: {}", (message: string) => {
  assert.ok(world.error instanceof TypeError, "expected a TypeError");
  assert.strictEqual(world.error.message, message);
});
