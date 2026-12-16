import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { ce } from "@/web/dom-helpers/ce";
import { elementFactory } from "@/web/dom-helpers/elementFactory";
import { existingElementFactory } from "@/web/dom-helpers/existingElementFactory";
import { qs } from "@/web/dom-helpers/qs";
import { qsa } from "@/web/dom-helpers/qsa";
import { getPresent, type LibraryWorld } from "./world";

const madeFactory = (world: LibraryWorld) => getPresent(world.factory, "the element factory");

/** Makes a factory with `make`, keeping it or the error it throws. */
const makeFactory = (world: LibraryWorld, make: () => LibraryWorld["factory"]): void => {
  world.error = undefined;
  try {
    world.factory = make();
  } catch (error) {
    world.error = error;
  }
};

When("I make an element factory for {string}", function (this: LibraryWorld, selector: string) {
  makeFactory(this, () => elementFactory(selector));
});

When(
  "I make an existing element factory for {string}",
  function (this: LibraryWorld, selector: string) {
    makeFactory(this, () => existingElementFactory(selector));
  },
);

When(
  "I set its {string} attribute to {string}, toggle its {string} class and add a factory for {string}",
  function (this: LibraryWorld, name: string, value: string, className: string, child: string) {
    madeFactory(this).attr(name, value).toggleClass(className).add(elementFactory(child));
  },
);

When("I clear it", function (this: LibraryWorld) {
  madeFactory(this).clear();
});

When("it listens for {string} events", function (this: LibraryWorld, eventName: string) {
  madeFactory(this).ev(eventName, (_factory, event) => this.heard.push(event.type));
});

When("the {string} element is clicked", function (this: LibraryWorld, selector: string) {
  const element = document.querySelector(selector);
  assert.ok(element instanceof getPresent(this.dom, "the HTML").window.HTMLElement);
  element.click();
});

Then("the factory's element should be {string}", function (this: LibraryWorld, html: string) {
  assert.strictEqual(madeFactory(this).get().outerHTML, html);
});

Then("the page should still read {string} in {string}", function (text: string, selector: string) {
  assert.strictEqual(document.querySelector(selector)?.textContent, text);
});

Then(
  "the factory should have heard {int} {string} event(s)",
  function (this: LibraryWorld, count: number, eventName: string) {
    assert.deepStrictEqual(this.heard, Array<string>(count).fill(eventName));
  },
);

Then(
  "qs, qsa and ce should find {string}, count {int} {string} and create a {string}",
  function (selector: string, count: number, listSelector: string, tag: string) {
    assert.strictEqual(qs(selector), document.querySelector(selector));
    assert.strictEqual(qsa(listSelector).length, count);
    assert.strictEqual(ce(tag).localName, tag);
  },
);
