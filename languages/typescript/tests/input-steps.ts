import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { bindPageLeave } from "@/web/input/bindPageLeave";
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

Then("the player should have left {int} time(s)", function (this: LibraryWorld, times: number) {
  assert.strictEqual(this.heard.length, times);
});
