import type { JsonValue } from '../json/JsonValue.js'
import { YamlParser } from './parsing/YamlParser.js'

/**
 * The value of a single YAML document, read with the YAML 1.2 core schema like js-yaml's `load`.
 * Throws a YamlError (a SyntaxError) when the text is not one valid document.
 */
export const getParsedYaml = (text: string): JsonValue => {
  if (typeof text !== 'string') throw new TypeError('yaml must be a string')
  return new YamlParser(text).readSingleDocument() as JsonValue
}
