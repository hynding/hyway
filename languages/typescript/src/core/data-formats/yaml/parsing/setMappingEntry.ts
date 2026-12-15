import type { YamlCursor } from './YamlCursor.js'

/** A mapping under construction; keys are strings, as in a JavaScript object. */
export type Mapping = Record<string, unknown>

/** A key and value read from a mapping, with where the key starts for errors. */
export interface MappingEntry {
  key: unknown
  value: unknown
  keyPosition: number
}

/**
 * Adds the entry to `mapping`. Scalar keys become strings the way JavaScript converts them
 * (`1` to "1", `null` to "null"); collection keys and repeated keys fail at the key's position.
 */
export function setMappingEntry(cursor: YamlCursor, mapping: Mapping, entry: MappingEntry): void {
  if (typeof entry.key === 'object' && entry.key !== null) {
    cursor.failAt(entry.keyPosition, 'object-based map does not support complex keys')
  }
  const key = String(entry.key)
  if (Object.prototype.hasOwnProperty.call(mapping, key)) cursor.failAt(entry.keyPosition, 'duplicated mapping key')
  // Assigning `__proto__` would change the prototype instead of adding a key.
  Object.defineProperty(mapping, key, { value: entry.value, enumerable: true, writable: true, configurable: true })
}
