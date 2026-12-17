import { TEMPLATE_REGISTRY } from "./TEMPLATE_REGISTRY.js";

/** The template registered as `name`, or null. */
export const getRegisteredTemplate = (name: string): HTMLTemplateElement | null =>
  TEMPLATE_REGISTRY.templates.get(name) ?? null;
