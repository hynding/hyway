import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { component } from "@/web/components/component";
import type { componentConfig } from "@/web/components/componentConfig";
import type { ComponentState } from "@/web/components/ComponentState";
import { iterate } from "@/web/components/directives/iterate";
import { registerBoxComponent } from "@/web/components/elements/box";
import { registerListComponent } from "@/web/components/elements/list";
import { register } from "@/web/components/register";
import { renderer } from "@/web/renderers/DOMRenderer";
import { getPresent, type LibraryWorld } from "./world";

const NOT_FOUND = 404;

/** The scenario's components, by canonical name. */
const COMPONENTS: Partial<Record<string, componentConfig>> = {
  profile: {
    name: "test-profile",
    data: {
      name: "Ada",
      tags: ["maths", "engines"],
      role: { title: "programmer" },
      born: 1815,
      isAdmin: true,
      papers: 3n,
      mark: Symbol("star"),
      missing: null,
    },
    computed: {
      greeting(this: ComponentState) {
        return `Hello, ${String(this.name)}`;
      },
    },
    methods: {
      rename(this: ComponentState) {
        this.name = "Grace";
      },
    },
    template: `
      <p class="name" data-bind="name"></p>
      <p class="greeting" data-bind="greeting"></p>
      <p class="tags" data-bind="tags"></p>
      <p class="role" data-bind="role"></p>
      <p class="born" data-bind="born"></p>
      <p class="admin" data-bind="isAdmin"></p>
      <p class="papers" data-bind="papers"></p>
      <p class="mark" data-bind="mark"></p>
      <p class="missing" data-bind="missing"></p>
      <p class="unknown" data-bind="unknown"></p>
      <input data-value="name">
      <textarea data-value="born"></textarea>
      <p data-value="name"></p>
      <button class="rename" data-click="rename">Rename</button>
      <button class="no-method" data-click="name">Name</button>`,
  },
  toggle: {
    name: "test-toggle",
    data: { isOpen: false },
    methods: {
      toggle(this: ComponentState) {
        this.isOpen = this.isOpen !== true;
      },
    },
    template: `
      <span class="before"></span><p class="panel" data-when="isOpen"></p><span class="after"></span>
      <div class="hint" data-show="isOpen"></div>
      <button class="toggle" data-click="toggle">Toggle</button>`,
  },
  loader: {
    name: "test-loader",
    data: { status: "idle" },
    async mounted(this: ComponentState) {
      await Promise.resolve();
      this.status = "loaded";
    },
    template: `<p class="status" data-bind="status"></p>`,
  },
};

/** Waits for the component's mount, which runs after the current task. */
const settle = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/** Runs `action`, keeping the error it throws or rejects with. */
const attempt = async (world: LibraryWorld, action: () => unknown): Promise<void> => {
  world.error = undefined;
  try {
    await action();
  } catch (error) {
    world.error = error;
  }
};

const addedElement = (world: LibraryWorld): HTMLElement =>
  getPresent(world.element, "the added element");

/** Where the element rendered its template: its shadow root, or the element itself. */
const elementRoot = (world: LibraryWorld): ParentNode => {
  const element = addedElement(world);
  return element.shadowRoot ?? element;
};

const findInElement = (world: LibraryWorld, selector: string): Element | null =>
  elementRoot(world).querySelector(selector);

const requireInElement = (world: LibraryWorld, selector: string): Element =>
  getPresent(findInElement(world, selector) ?? undefined, `the element's "${selector}"`);

/** The component element's state. */
const elementState = (world: LibraryWorld): ComponentState => {
  const element = addedElement(world);
  if (!("state" in element)) throw new TypeError("the element is not a component");
  return element.state as ComponentState;
};

/** A fetch that serves the scenario's files and answers 404 for any other path. */
const serveFiles =
  (files: Map<string, string>) =>
  (path: string): Promise<Response> => {
    const text = files.get(path);
    return Promise.resolve(
      text === undefined
        ? new Response("", { status: NOT_FOUND, statusText: "Not Found" })
        : new Response(text),
    );
  };

/** Registers the template file at `path` through a fetch that serves the scenario's files. */
const registerFile = async (world: LibraryWorld, path: string, localName?: string) => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = serveFiles(world.files) as typeof fetch;
  try {
    await attempt(world, () => register(path, localName));
  } finally {
    globalThis.fetch = realFetch;
  }
};

Given("the {string} component is defined", function (name: string) {
  if (name === "list") {
    registerListComponent();
    return;
  }
  if (name === "box") {
    registerBoxComponent();
    return;
  }
  component(getPresent(COMPONENTS[name], `the "${name}" component`));
});

Given("the file {string} reads:", function (this: LibraryWorld, path: string, text: string) {
  this.files.set(path, text);
});

When("I add a {string} element to the page", async function (this: LibraryWorld, tag: string) {
  this.element = document.createElement(tag);
  document.body.append(this.element);
  await settle();
});

When("I remove the element from the page", function (this: LibraryWorld) {
  addedElement(this).remove();
});

When("I add the element back to the page", function (this: LibraryWorld) {
  document.body.append(addedElement(this));
});

When(
  "I set the element's {string} state to {string}",
  function (this: LibraryWorld, key: string, value: string) {
    elementState(this)[key] = value;
  },
);

When(
  "I set the element's {string} state to:",
  function (this: LibraryWorld, key: string, json: string) {
    elementState(this)[key] = JSON.parse(json);
  },
);

When(
  "I type {string} into the element's {string}",
  function (this: LibraryWorld, text: string, selector: string) {
    const field = requireInElement(this, selector);
    if (!(field instanceof HTMLElement) || !("value" in field)) {
      throw new TypeError(`the element's "${selector}" is not a form field`);
    }
    field.value = text;
    field.dispatchEvent(new (getPresent(this.dom, "the HTML").window.Event)("input"));
  },
);

When("I click the element's {string}", function (this: LibraryWorld, selector: string) {
  const target = requireInElement(this, selector);
  if (!(target instanceof HTMLElement)) throw new TypeError(`"${selector}" is not clickable`);
  target.click();
});

When("I read the iteration of the {string} element", function (this: LibraryWorld, id: string) {
  this.iteration = undefined;
  this.error = undefined;
  const element = getPresent(document.getElementById(id) ?? undefined, `the "${id}" element`);
  try {
    iterate(renderer, (iteration) => {
      this.iteration = iteration;
    })(element);
  } catch (error) {
    this.error = error;
  }
});

When("I register the template file {string}", async function (this: LibraryWorld, path: string) {
  await registerFile(this, path);
});

When(
  "I register the template file {string} as {string}",
  async function (this: LibraryWorld, path: string, localName: string) {
    await registerFile(this, path, localName);
  },
);

When(
  "I define the {string} component from its registered template",
  function (this: LibraryWorld, name: string) {
    this.error = undefined;
    try {
      component({ name, data: { title: "Registered" } });
    } catch (error) {
      this.error = error;
    }
  },
);

Then(
  "the element's {string} should read {string}",
  function (this: LibraryWorld, selector: string, text: string) {
    assert.strictEqual(requireInElement(this, selector).textContent, text);
  },
);

Then(
  "the element's {string} should hold {string}",
  function (this: LibraryWorld, selector: string, value: string) {
    const field = requireInElement(this, selector);
    assert.ok("value" in field, `the element's "${selector}" is not a form field`);
    assert.strictEqual(field.value, value);
  },
);

Then("the element's {string} should be present", function (this: LibraryWorld, selector: string) {
  assert.notStrictEqual(findInElement(this, selector), null);
});

Then("the element's {string} should be absent", function (this: LibraryWorld, selector: string) {
  assert.strictEqual(findInElement(this, selector), null);
});

/** The CSS display of the element's `selector`. */
const displayOf = (world: LibraryWorld, selector: string): string => {
  const target = requireInElement(world, selector);
  if (!(target instanceof HTMLElement)) throw new TypeError(`"${selector}" has no style`);
  return target.style.display;
};

Then("the element's {string} should be shown", function (this: LibraryWorld, selector: string) {
  assert.strictEqual(displayOf(this, selector), "block");
});

Then("the element's {string} should be hidden", function (this: LibraryWorld, selector: string) {
  assert.strictEqual(displayOf(this, selector), "none");
});

Then(
  "the texts of the element's {string} should be {string}",
  function (this: LibraryWorld, selector: string, texts: string) {
    const found = Array.from(
      elementRoot(this).querySelectorAll(selector),
      (item) => item.textContent,
    );
    assert.strictEqual(found.join(", "), texts);
  },
);

Then(
  "the iteration should repeat {int} children as {string} over {string}",
  function (this: LibraryWorld, count: number, id: string, data: string) {
    const iteration = getPresent(this.iteration, "the iteration");
    assert.deepStrictEqual(
      { count: iteration.children.length, id: iteration.id, data: iteration.data },
      { count, id, data },
    );
  },
);

Then("the page should have a script reading {string}", function (text: string) {
  const scripts = Array.from(document.body.querySelectorAll("script"), (script) => script.text);
  assert.ok(scripts.includes(text), `no script reads ${text}`);
});

Then(
  "it should fail with {word}: {}",
  function (this: LibraryWorld, name: string, message: string) {
    assert.ok(this.error instanceof Error, "expected an error");
    assert.deepStrictEqual(
      { name: this.error.name, message: this.error.message },
      { name, message },
    );
  },
);
