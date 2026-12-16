import type { ComponentState } from "../ComponentState.js";

/** The text for an object: a list's items joined by commas, another object as JSON, nothing for null. */
const getObjectText = (value: object | null, state: ComponentState): string => {
  if (value === null) return "";
  return Array.isArray(value)
    ? value.map((item: unknown) => getBindingText(item, state)).join(", ")
    : JSON.stringify(value);
};

/**
 * The text `data-bind` shows for `value`: a function's result, a list's items joined by commas,
 * an object as JSON, and nothing for null or undefined.
 */
export const getBindingText = (value: unknown, state: ComponentState): string => {
  switch (typeof value) {
    case "string":
      return value;
    case "function":
      return getBindingText((value as (this: ComponentState) => unknown).call(state), state);
    case "object":
      return getObjectText(value, state);
    case "symbol":
      return value.description ?? "";
    case "undefined":
      return "";
    case "number":
    case "boolean":
    case "bigint":
      return String(value);
  }
};
