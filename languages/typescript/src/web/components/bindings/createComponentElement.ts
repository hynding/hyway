import type { componentConfig } from "../componentConfig.js";
import type { ComponentState } from "../ComponentState.js";
import { bindDirectives } from "./bindDirectives.js";
import { ComponentView } from "./ComponentView.js";
import { createComponentState } from "./createComponentState.js";

/** Every value the config gives the state, later groups winning on a shared key. */
const getInitialValues = (config: componentConfig): ComponentState => ({
  ...config.props,
  ...config.data,
  ...config.computed,
  ...config.methods,
});

/** A custom element class that renders `template` and binds its directives to the config's state. */
export const createComponentElement = (
  config: componentConfig,
  template: HTMLTemplateElement,
): CustomElementConstructor => {
  const computedKeys = Object.keys(config.computed ?? {});

  return class ComponentElement extends HTMLElement {
    readonly name = config.name;
    readonly root: ShadowRoot | HTMLElement;
    readonly state: ComponentState;
    private readonly view = new ComponentView();
    private isMounted = false;

    constructor() {
      super();
      this.root = config.shadow === true ? this.attachShadow({ mode: "open" }) : this;
      this.state = createComponentState(getInitialValues(config), (key) => {
        this.view.refresh([key, ...computedKeys]);
      });
    }

    connectedCallback(): void {
      if (this.isMounted) {
        this.view.attach();
        this.view.refreshAll();
        return;
      }
      this.isMounted = true;
      // A new element may not have children yet, so the template goes in on its first connect.
      this.root.append(template.content.cloneNode(true));
      void this.mount();
    }

    disconnectedCallback(): void {
      this.view.detach();
    }

    /** Runs `mounted`, then binds the directives and renders them, once per element. */
    private async mount(): Promise<void> {
      await config.mounted?.call(this.state);
      bindDirectives(this.root, this.state, this.view);
      this.view.refreshAll();
    }
  };
};
