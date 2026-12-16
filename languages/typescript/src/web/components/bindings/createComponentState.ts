import type { ComponentState } from "../ComponentState.js";

/** A state over a copy of `values` whose keys call `onChange` with their name after every write. */
export const createComponentState = (
  values: ComponentState,
  onChange: (key: string) => void,
): ComponentState => {
  const store: ComponentState = { ...values };
  const state: ComponentState = {};
  Object.keys(store).forEach((key) => {
    Object.defineProperty(state, key, {
      get: () => store[key],
      set: (value: unknown) => {
        store[key] = value;
        onChange(key);
      },
      enumerable: true,
    });
  });
  return state;
};
