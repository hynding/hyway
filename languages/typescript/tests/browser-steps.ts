import assert from "assert";
import { Given, When, Then, world } from "@cucumber/cucumber";
import { JSDOM } from "jsdom";
import { elementFactory } from "@/web/dom-helpers/elementFactory";
import { NodeRenderer } from "@/web/renderers/NodeRenderer";
import { nodeToArray } from "@/web/utilities/nodeToArray";

Given("the following HTML", (html: string) => {
  world.dom = new JSDOM(html);
  global.window = world.dom.window;
  global.document = world.dom.window.document;
  global.Node = world.dom.window.Node;
  global.DOMParser = world.dom.window.DOMParser;
});

Given("the following node template", (json: string) => {
  world.template = JSON.parse(json);
});

When("I render the node template", () => {
  world.container = document.createElement("div");
  world.container.append(new NodeRenderer().render(world.template));
});

When("I convert the document body to a node template and render it", () => {
  world.container = new NodeRenderer().render(nodeToArray(document.body) as any);
});

Then("the rendered HTML should be", (html: string) => {
  assert.strictEqual(world.container.innerHTML, html);
});

Then("the rendered HTML should match the original HTML without comments", () => {
  assert.strictEqual(
    world.container.innerHTML,
    document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, ""),
  );
});

Then(
  "the rendered {string} element should be in the {word} namespace",
  (selector: string, namespace: string) => {
    const namespaces: Record<string, string> = {
      HTML: "http://www.w3.org/1999/xhtml",
      SVG: "http://www.w3.org/2000/svg",
    };
    assert.strictEqual(
      world.container.querySelector(selector)?.namespaceURI,
      namespaces[namespace],
    );
  },
);
