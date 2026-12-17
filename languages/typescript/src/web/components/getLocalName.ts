import { TEMPLATE_REGISTRY } from "./TEMPLATE_REGISTRY.js";

/** The tag name the template `name` is defined under: its local name, or `name` itself. */
export const getLocalName = (name: string): string =>
  TEMPLATE_REGISTRY.localNames.get(name) ?? name;
