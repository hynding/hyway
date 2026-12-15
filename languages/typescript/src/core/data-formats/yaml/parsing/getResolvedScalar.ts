// YAML 1.2 core schema: how a plain scalar's text becomes null, a boolean, a number or a string.

const NULL_TEXTS = ['', '~', 'null', 'Null', 'NULL']
const TRUE_TEXTS = ['true', 'True', 'TRUE']
const FALSE_TEXTS = ['false', 'False', 'FALSE']
const IMPLICIT_INTEGER = /^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$/
const EXPLICIT_INTEGER = /^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$/
const FLOAT = /^(?:[-+]?[0-9]+(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/
const INTEGER_RADIXES: Readonly<Record<string, number>> = { '0b': 2, '0o': 8, '0x': 16 }
const DECIMAL_RADIX = 10
const PREFIX_LENGTH = 2

/** A plain scalar's value: null, a boolean, a finite number or else the text itself. */
export function getResolvedScalar(text: string): null | boolean | number | string {
  if (getNullScalar(text) === null) return null
  return getBooleanScalar(text) ?? getIntegerScalar(text, IMPLICIT_INTEGER) ?? getFloatScalar(text) ?? text
}

/** null when `text` is a YAML null, otherwise undefined. */
export function getNullScalar(text: string): null | undefined {
  return NULL_TEXTS.includes(text) ? null : undefined
}

/** The boolean `text` spells, or undefined. */
export function getBooleanScalar(text: string): boolean | undefined {
  if (TRUE_TEXTS.includes(text)) return true
  if (FALSE_TEXTS.includes(text)) return false
  return undefined
}

/** The finite integer `text` spells in the given pattern, or undefined. */
export function getIntegerScalar(text: string, pattern: RegExp = EXPLICIT_INTEGER): number | undefined {
  if (!pattern.test(text)) return undefined
  const sign = text.startsWith('-') ? -1 : 1
  const unsigned = text.startsWith('-') || text.startsWith('+') ? text.slice(1) : text
  const radix = INTEGER_RADIXES[unsigned.slice(0, PREFIX_LENGTH)]
  const value = radix === undefined
    ? sign * parseInt(unsigned, DECIMAL_RADIX)
    : sign * parseInt(unsigned.slice(PREFIX_LENGTH), radix)
  return Number.isFinite(value) ? value : undefined
}

/** The number `text` spells as a float (including .inf and .nan), or undefined when it overflows. */
export function getFloatScalar(text: string): number | undefined {
  if (!FLOAT.test(text)) return undefined
  const lower = text.toLowerCase()
  const sign = lower.startsWith('-') ? -1 : 1
  const unsigned = lower.startsWith('-') || lower.startsWith('+') ? lower.slice(1) : lower
  if (unsigned === '.inf') return sign * Infinity
  if (unsigned === '.nan') return NaN
  const value = sign * parseFloat(unsigned)
  return Number.isFinite(value) ? value : undefined
}
