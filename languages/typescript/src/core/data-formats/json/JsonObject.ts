import type { JsonValue } from './JsonValue.js'

/** A JSON object: a plain object whose values are JSON values. */
export type JsonObject = { [key: string]: JsonValue }
