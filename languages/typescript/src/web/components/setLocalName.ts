import { TEMPLATE_REGISTRY } from "./TEMPLATE_REGISTRY.js";

/** Defines the template `name` under the tag `localName`; throws a RangeError when `name` already has one. */
export const setLocalName = (localName: string, name: string): void => {
  if (TEMPLATE_REGISTRY.localNames.has(name)) {
    throw new RangeError(`Custom template with name ${name} already exists`);
  }
  TEMPLATE_REGISTRY.localNames.set(name, localName);
};
