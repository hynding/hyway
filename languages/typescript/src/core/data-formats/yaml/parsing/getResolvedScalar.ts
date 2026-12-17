// YAML 1.2 core schema: how a plain scalar's text becomes null, a boolean, a number or a string.
import { getBooleanScalar } from "./getBooleanScalar.js";
import { getFloatScalar } from "./getFloatScalar.js";
import { getIntegerScalar } from "./getIntegerScalar.js";
import { getNullScalar } from "./getNullScalar.js";

const IMPLICIT_INTEGER = /^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$/;

/** A plain scalar's value: null, a boolean, a finite number or else the text itself. */
export function getResolvedScalar(text: string): null | boolean | number | string {
  if (getNullScalar(text) === null) return null;
  return (
    getBooleanScalar(text) ??
    getIntegerScalar(text, IMPLICIT_INTEGER) ??
    getFloatScalar(text) ??
    text
  );
}
