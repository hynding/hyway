import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { JSDOM } from "jsdom";
import type { NodeChild } from "@/web/renderers/NodeChild";
import { NodeRenderer } from "@/web/renderers/NodeRenderer";
import type { NodeTemplate } from "@/web/renderers/NodeTemplate";
import { nodeToArray } from "@/web/utilities/nodeToArray";
import { getPresent, type LibraryWorld } from "./world";

const NAMESPACES: Partial<Record<string, string>> = {
  HTML: "http://www.w3.org/1999/xhtml",
  SVG: "http://www.w3.org/2000/svg",
};

/** The element a "When I render" step produced. */
const renderedElement = (world: LibraryWorld): Element =>
  getPresent(world.container, "the rendered element");

/** Whether a list of nodes is one element template: a tag name first. */
const isElementTemplate = (list: NodeTemplate | NodeChild[]): list is NodeTemplate =>
  typeof list[0] === "string";

/** A node child that is an element template. */
const asTemplate = (child: NodeChild): NodeTemplate => {
  if (!Array.isArray(child) || !isElementTemplate(child)) {
    throw new TypeError("expected an element template");
  }
  return child;
};

Given("the following HTML", function (this: LibraryWorld, html: string) {
  const dom = new JSDOM(html);
  this.dom = dom;
  // The code under test reads the browser globals, so the scenario's window stands in for them.
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    Node: dom.window.Node,
    Element: dom.window.Element,
    HTMLElement: dom.window.HTMLElement,
    DOMParser: dom.window.DOMParser,
    customElements: dom.window.customElements,
  });
});

/** A template as a list of children: a list stays a list, one element template becomes a list of one. */
const toChildList = (child: NodeChild): NodeChild[] => {
  if (!Array.isArray(child)) throw new TypeError("expected a template or a list of children");
  return isElementTemplate(child) ? [child] : child;
};

Given("the following node template", function (this: LibraryWorld, json: string) {
  this.template = toChildList(JSON.parse(json) as NodeChild);
});

When("I render the node template", function (this: LibraryWorld) {
  const container = document.createElement("div");
  container.append(new NodeRenderer().render(getPresent(this.template, "the node template")));
  this.container = container;
});

When("I convert the document body to a node template and render it", function (this: LibraryWorld) {
  this.container = new NodeRenderer().render(asTemplate(nodeToArray(document.body)));
});

Then("the rendered HTML should be", function (this: LibraryWorld, html: string) {
  assert.strictEqual(renderedElement(this).innerHTML, html);
});

Then(
  "the rendered HTML should match the original HTML without comments",
  function (this: LibraryWorld) {
    assert.strictEqual(
      renderedElement(this).innerHTML,
      document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, ""),
    );
  },
);

Then(
  "the rendered {string} element should be in the {word} namespace",
  function (this: LibraryWorld, selector: string, namespace: string) {
    assert.strictEqual(
      renderedElement(this).querySelector(selector)?.namespaceURI,
      NAMESPACES[namespace],
    );
  },
);
