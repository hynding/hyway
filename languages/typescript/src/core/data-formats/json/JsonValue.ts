import type { JsonArray } from './JsonArray.js'
import type { JsonObject } from './JsonObject.js'

/** A value that JSON can hold: null, a boolean, a number, a string, an array or a plain object of them. */
export type JsonValue = null | boolean | number | string | JsonArray | JsonObject
