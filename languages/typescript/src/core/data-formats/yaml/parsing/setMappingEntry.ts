import type { JsonObject } from '../../json/JsonObject.js'
import type { JsonValue } from '../../json/JsonValue.js'
import type { YamlCursor } from './YamlCursor.js'

/** A key and value read from a mapping, with where the key starts for errors. */
export interface MappingEntry {
  key: JsonValue
  value: JsonValue
  keyPosition: number
}

/**
 * Adds the entry to `mapping`. Scalar keys become strings the way JavaScript converts them
 * (`1` to "1", `null` to "null"); collection keys and repeated keys fail at the key's position.
 */
export function setMappingEntry(cursor: YamlCursor, mapping: JsonObject, entry: MappingEntry): void {
  if (typeof entry.key === 'object' && entry.key !== null) {
    cursor.failAt(entry.keyPosition, 'object-based map does not support complex keys')
  }
  const key = String(entry.key)
  if (Object.hasOwn(mapping, key)) cursor.failAt(entry.keyPosition, 'duplicated mapping key')
  // Assigning `__proto__` would change the prototype instead of adding a key.
  Object.defineProperty(mapping, key, { value: entry.value, enumerable: true, writable: true, configurable: true })
}
