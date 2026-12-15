// Block-style YAML output in the layout of js-yaml's `dump` (without anchors: a value that
// appears twice is written twice).
import { getNumberText } from './getNumberText.js'
import { getScalarStyle } from './getScalarStyle.js'
import { getScalarText } from './getScalarText.js'
import type { ScalarLayout } from './ScalarLayout.js'

/** Resolved writing options. */
export interface WriterOptions {
  indent: number
  sortKeys: boolean
  lineWidth: number
}

const MAX_KEY_LENGTH = 1024
const MIN_COMPACT_INDENT = 2

type PlainObject = Record<string, unknown>
type Start = 'same-line' | 'new-line'

/** Writes one value as a YAML document. */
export class YamlWriter {
  private readonly options: WriterOptions
  private readonly ancestors = new Set<object>()
  /** Whether the last scalar written keeps trailing line breaks that the next document must not absorb. */
  private isOpenEnded = false

  constructor(options: WriterOptions) {
    this.options = options
  }

  /** The YAML document for `value`, ending with a line break. */
  writeDocument(value: unknown): string {
    if (value === undefined) return ''
    const text = `${this.writeValue(value, 0, 'compact')}\n`
    return this.isOpenEnded ? `${text}...\n` : text
  }

  private writeValue(value: unknown, level: number, placement: 'compact' | 'own-line'): string {
    if (Array.isArray(value)) return this.writeCollection(value, level, placement)
    if (isPlainObject(value)) return this.writeCollection(value, level, placement)
    return this.writeScalar(value, level)
  }

  private writeCollection(value: unknown[] | PlainObject, level: number, placement: 'compact' | 'own-line'): string {
    const entries = Array.isArray(value) ? value : this.getEntries(value)
    if (entries.length === 0) {
      this.isOpenEnded = false
      return Array.isArray(value) ? '[]' : '{}'
    }
    if (this.ancestors.has(value)) throw new TypeError('cannot dump a circular structure')
    this.ancestors.add(value)
    // With an indent of 1 a nested collection cannot share its parent's line.
    const start = placement === 'compact' && !(this.options.indent < MIN_COMPACT_INDENT && level > 0) ? 'same-line' : 'new-line'
    const body = Array.isArray(value)
      ? this.writeSequence(value, level, start)
      : this.writeMapping(entries as [string, unknown][], level, start)
    this.ancestors.delete(value)
    if (start === 'same-line' && level > 0 && this.options.indent > MIN_COMPACT_INDENT) {
      return ' '.repeat(this.options.indent - MIN_COMPACT_INDENT) + body
    }
    return body
  }

  private getEntries(value: PlainObject): [string, unknown][] {
    const keys = Object.keys(value).filter(key => value[key] !== undefined)
    if (this.options.sortKeys) keys.sort()
    return keys.map(key => [key, value[key]])
  }

  // A collection that starts on the same line continues the line of its `-` or key.
  private writeSequence(items: unknown[], level: number, start: Start): string {
    let result = ''
    for (const item of items) {
      const text = this.writeValue(item === undefined ? null : item, level + 1, 'compact')
      if (start === 'new-line' || result !== '') result += this.newLine(level)
      result += text === '' || text.startsWith('\n') ? '-' : '- '
      result += text
    }
    return result
  }

  private writeMapping(entries: [string, unknown][], level: number, start: Start): string {
    let result = ''
    for (const [key, value] of entries) {
      if (start === 'new-line' || result !== '') result += this.newLine(level)
      const keyText = this.writeKey(key, level + 1)
      const isExplicit = key.includes('\n') || isTooLongForKey(keyText)
      if (isExplicit) result += `? ${keyText}${this.newLine(level)}`
      else result += keyText
      const valueText = this.writeValue(value, level + 1, isExplicit ? 'compact' : 'own-line')
      result += valueText === '' || valueText.startsWith('\n') ? ':' : ': '
      result += valueText
    }
    return result
  }

  private writeKey(key: string, level: number): string {
    this.isOpenEnded = false
    return getScalarText({ ...this.getLayout(key, level), isKey: true })
  }

  private writeScalar(value: unknown, level: number): string {
    this.isOpenEnded = false
    if (value === null) return 'null'
    if (typeof value === 'boolean') return String(value)
    if (typeof value === 'number') return getNumberText(value)
    if (typeof value !== 'string') {
      throw new TypeError(`unacceptable kind of an object to dump ${Object.prototype.toString.call(value)}`)
    }
    const layout = this.getLayout(value, level)
    const style = getScalarStyle(layout)
    this.isOpenEnded = (style === 'literal' || style === 'folded') && (value === '\n' || value.endsWith('\n\n'))
    return getScalarText(layout)
  }

  private getLayout(text: string, level: number): ScalarLayout {
    return { text, level, isKey: false, indent: this.options.indent, lineWidth: this.options.lineWidth }
  }

  private newLine(level: number): string {
    return `\n${' '.repeat(this.options.indent * level)}`
  }
}

function isPlainObject(value: unknown): value is PlainObject {
  if (typeof value !== 'object' || value === null) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === null || prototype === Object.prototype
}

// Keys longer than 1024 characters must be written as explicit `? key` entries.
function isTooLongForKey(keyText: string): boolean {
  return keyText.length > MAX_KEY_LENGTH && [...keyText].length > MAX_KEY_LENGTH
}
