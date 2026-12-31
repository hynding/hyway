import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { Vector } from "@/core/math/geometry/Vector";
import { getRequiredElement } from "@/web/dom-helpers/getRequiredElement";
import { bindHeldArrows } from "@/web/input/bindHeldArrows";
import { bindPageLeave } from "@/web/input/bindPageLeave";
import { isTypedIn } from "@/web/pages/isTypedIn";
import { getPresent, type LibraryWorld } from "./world";

const PAGE_URL = "https://game.example/";

/** Hides or shows the scenario's browser tab, the way a browser tells the page. */
const setTabVisibility = (world: LibraryWorld, visibility: DocumentVisibilityState): void => {
  const { window } = getPresent(world.dom, "the HTML");
  Object.defineProperty(window.document, "hidden", {
    configurable: true,
    value: visibility === "hidden",
  });
  window.document.dispatchEvent(new window.Event("visibilitychange"));
};

Given("I listen for the player leaving the page", function (this: LibraryWorld) {
  const dom = getPresent(this.dom, "the HTML");
  dom.reconfigure({ url: PAGE_URL });
  this.stopListening = bindPageLeave(dom.window as unknown as Window, () => {
    this.heard.push("leave");
  });
});

When("the browser tab is hidden", function (this: LibraryWorld) {
  setTabVisibility(this, "hidden");
});

When("the browser tab is shown", function (this: LibraryWorld) {
  setTabVisibility(this, "visible");
});

When(
  "a page from {string} sends the message {string}",
  function (this: LibraryWorld, origin: string, data: string) {
    const { window } = getPresent(this.dom, "the HTML");
    window.dispatchEvent(new window.MessageEvent("message", { origin, data }));
  },
);

When("I stop listening for the player leaving the page", function (this: LibraryWorld) {
  getPresent(this.stopListening, "the listener")();
});

Given("I listen for the arrows held", function (this: LibraryWorld) {
  const dom = getPresent(this.dom, "the HTML");
  const tell = ({ x, y }: Vector): void => {
    this.heard.push(`${String(x)},${String(y)}`);
  };
  this.stopListening = bindHeldArrows(dom.window as unknown as Window, tell, isTypedIn);
});

/** Sends keys to the scenario's page: `+KeyW` goes down, `-KeyW` up, `+Control+KeyW` with Control. */
When("the keys {string} go down and up", function (this: LibraryWorld, keys: string) {
  const { window } = getPresent(this.dom, "the HTML");
  for (const [key] of keys.matchAll(/\S+/g)) {
    const type = key.startsWith("+") ? "keydown" : "keyup";
    const modifiers = { ctrlKey: key.includes("Control") };
    const code = key.replace("Control+", "").slice(1);
    window.dispatchEvent(new window.KeyboardEvent(type, { code, ...modifiers }));
  }
});

When(
  "the key {string} goes down in the field {string}",
  function (this: LibraryWorld, code: string, id: string) {
    const { window } = getPresent(this.dom, "the HTML");
    const event = new window.KeyboardEvent("keydown", { code, bubbles: true });
    getRequiredElement(id, HTMLElement).dispatchEvent(event);
  },
);

When("the window is left", function (this: LibraryWorld) {
  const { window } = getPresent(this.dom, "the HTML");
  window.dispatchEvent(new window.Event("blur"));
});

When("I stop listening for the arrows held", function (this: LibraryWorld) {
  getPresent(this.stopListening, "the listener")();
});

Then("the arrows should have pointed {string}", function (this: LibraryWorld, pointed: string) {
  assert.strictEqual(this.heard.join(" "), pointed);
});

Then("the player should have left {int} time(s)", function (this: LibraryWorld, times: number) {
  assert.strictEqual(this.heard.length, times);
});
