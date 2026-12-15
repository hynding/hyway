// How js-yaml's presenter picks a string's style: plain when that reads back as the same
// string, block styles for multi-line or long text, quotes otherwise.
import { UNLIMITED_YAML_LINE_WIDTH } from '../constants.js'
import { canBePlainKey, canBePlainValue, startsWithDocumentMarker } from './canBePlain.js'
import { isImplicitScalar } from './isImplicitScalar.js'
import type { ScalarLayout } from './ScalarLayout.js'

export type ScalarStyle = 'plain' | 'single-quoted' | 'double-quoted' | 'literal' | 'folded'

const INVISIBLE = /[\t\x7F-\xA0\u{2028}\u{2029}\u{FEFF}\u{FFFE}\u{FFFF}]/u
const WHITESPACE_ONLY = /^\s+$/
const JSON_ONE_LINE = /^[\x09\x20-\u{D7FF}\u{E000}-\u{FFFF}\u{10000}-\u{10FFFF}]*$/u
const JSON_MULTI_LINE = /^(?:[\x09\x20-\u{D7FF}\u{E000}-\u{FFFF}\u{10000}-\u{10FFFF}]|\n)*$/u
const SPACE_AROUND_BREAK = /[ \t]\n|\n[ \t]/
const BLOCK_CONTENT = /^(?:(?![\n\r\u{FEFF}])[\x09\x0A\x0D\x20-\x7E\x85\xA0-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]|\n)*$/u
const LEADING_SPACE = /^\n* /
const FOLD_POINT = / [^ \t]/
const MIN_FOLD_WIDTH = 40
const MAX_INDENT_INDICATOR = 9

/** Spaces before the string's content lines. */
export function getContentShift(layout: ScalarLayout): number {
  return layout.indent * Math.max(1, layout.level)
}

/** Spaces before the line that holds the parent collection, or -1 at the root. */
export function getParentShift(layout: ScalarLayout): number {
  return layout.level === 0 ? -1 : layout.indent * (layout.level - 1)
}

/** Width a folded line may take: the line width less the indentation, but at least 40. */
export function getFoldWidth(layout: ScalarLayout): number {
  if (layout.lineWidth === UNLIMITED_YAML_LINE_WIDTH) return Infinity
  return Math.max(Math.min(layout.lineWidth, MIN_FOLD_WIDTH), layout.lineWidth - getContentShift(layout))
}

/** The style a string is written in. */
export function getScalarStyle(layout: ScalarLayout): ScalarStyle {
  const { text } = layout
  if (INVISIBLE.test(text) || WHITESPACE_ONLY.test(text)) return 'double-quoted'
  const style = layout.isKey ? 'plain' : getLongOrMultilineStyle(layout)
  if (style === 'literal' || style === 'folded') {
    return layout.level === 0 && LEADING_SPACE.test(text) ? 'double-quoted' : style
  }
  if (style !== 'plain' || canBePlain(layout)) return style
  return canBeSingleQuoted(layout) ? 'single-quoted' : 'double-quoted'
}

function getLongOrMultilineStyle(layout: ScalarLayout): ScalarStyle {
  const isMultiline = layout.text.includes('\n')
  if (!canBeBlock(layout)) return isMultiline ? 'double-quoted' : 'plain'
  if (layout.lineWidth !== UNLIMITED_YAML_LINE_WIDTH && hasFoldableLine(layout)) return 'folded'
  return isMultiline ? 'literal' : 'plain'
}

function hasFoldableLine(layout: ScalarLayout): boolean {
  const width = getFoldWidth(layout)
  return layout.text.split('\n').some(line => line.length > width && line[0] !== ' ' && FOLD_POINT.test(line))
}

function canBePlain(layout: ScalarLayout): boolean {
  const { text } = layout
  if (text !== '' && !(layout.isKey ? canBePlainKey(text) : canBePlainValue(text))) return false
  if (getFirstLineShift(layout) === 0 && startsWithDocumentMarker(text)) return false
  return !isImplicitScalar(text) && text !== '='
}

function getFirstLineShift(layout: ScalarLayout): number {
  if (layout.isKey) return layout.indent * (layout.level - 1)
  return layout.level === 0 ? 0 : layout.indent * layout.level
}

function canBeSingleQuoted(layout: ScalarLayout): boolean {
  const pattern = layout.isKey ? JSON_ONE_LINE : JSON_MULTI_LINE
  return pattern.test(layout.text) && !SPACE_AROUND_BREAK.test(layout.text)
}

function canBeBlock(layout: ScalarLayout): boolean {
  if (!BLOCK_CONTENT.test(layout.text)) return false
  const contentIndent = getContentShift(layout) - getParentShift(layout)
  return !(contentIndent > MAX_INDENT_INDICATOR && LEADING_SPACE.test(layout.text))
}
