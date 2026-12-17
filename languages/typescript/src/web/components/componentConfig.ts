import type { ComponentState } from "./ComponentState.js";

/** How `component` defines a custom element: its tag name, template and state. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- published name; becomes ComponentConfig in 2.0
export interface componentConfig {
  /** The custom element's tag name, or the registered template's name when there is no `template`. */
  name: string;
  /** Renders into an open shadow root instead of the element itself. */
  shadow?: boolean;
  /** The element's HTML. Without it, the template registered under `name` is used. */
  template?: string;
  props?: ComponentState;
  data?: ComponentState;
  /** Values worked out from the state; they render again after every change. */
  computed?: Record<string, (this: ComponentState) => unknown>;
  /** Functions that `data-click` calls, with the state as `this`. */
  methods?: Record<string, (this: ComponentState, event?: Event) => unknown>;
  /** Runs once the element is connected, before its directives first render. */
  mounted?: (this: ComponentState) => unknown;
  [key: string]: unknown;
}
