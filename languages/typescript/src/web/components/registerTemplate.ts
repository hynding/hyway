import { TEMPLATE_REGISTRY } from "./TEMPLATE_REGISTRY.js";

/** Keeps `template` as `name`; throws a RangeError when `name` is taken. */
export const registerTemplate = (name: string, template: HTMLTemplateElement): void => {
  if (TEMPLATE_REGISTRY.templates.has(name)) {
    throw new RangeError(`Template with name ${name} already exists`);
  }
  TEMPLATE_REGISTRY.templates.set(name, template);
};
