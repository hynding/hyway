import { isSameValue } from "./isSameValue.ts";

const getWords = (value: unknown): string =>
  value === undefined ? "undefined" : JSON.stringify(value);

const expectSame = (actual: unknown, expected: unknown): void => {
  if (isSameValue(actual, expected)) return;
  throw new Error(`expected ${getWords(expected)}, got ${getWords(actual)}`);
};

const getThrown = (act: () => unknown): unknown => {
  try {
    act();
  } catch (error) {
    return error;
  }
  throw new Error("expected this to be refused, but it was not");
};

/** What a written-out step asks of Node's strict `assert`, for a browser. */
export const assert = {
  equal: expectSame,
  deepEqual: expectSame,
  ok: (value: unknown): void => {
    expectSame(Boolean(value), true);
  },
  /** Fails unless `act` throws an error with each of the fields of `expected`. */
  throws: (act: () => unknown, expected: Readonly<Record<string, unknown>>): void => {
    const thrown = getThrown(act);
    for (const [name, value] of Object.entries(expected)) {
      expectSame(thrown instanceof Object ? Reflect.get(thrown, name) : undefined, value);
    }
  },
};
