import { isWhiteSpaceOrLineBreak } from './characters.js'
import { END, NON_SPECIFIC_TAG, STANDARD_TAG_PREFIX } from './constants.js'
import type { YamlCursor } from './YamlCursor.js'

const TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/
const TAG_URI = /^(?:!|[^,[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()[\]])*$/i
const FLOW_INDICATORS = /[,[\]{}]/

/**
 * Reads the `!tag` property the cursor is on and returns the full tag name, or NON_SPECIFIC_TAG for a bare `!`.
 * `handles` maps `%TAG` handles to their prefixes.
 */
export function readTag(cursor: YamlCursor, handles: ReadonlyMap<string, string>): string | typeof NON_SPECIFIC_TAG {
  const ch = cursor.advance()
  if (ch === '<') return readVerbatimTag(cursor)
  const { handle, suffix } = readShorthandTag(cursor)
  const name = decodeTagName(cursor, suffix)
  const prefix = handles.get(handle)
  if (prefix !== undefined) return prefix + name
  if (handle === '!' && name === '') return NON_SPECIFIC_TAG
  if (handle === '!') return `!${name}`
  if (handle === '!!') return STANDARD_TAG_PREFIX + name
  return cursor.fail(`undeclared tag handle "${handle}"`)
}

/** Whether `handle` is a valid `%TAG` handle: `!`, `!!` or `!name!`. */
export function isTagHandle(handle: string): boolean {
  return TAG_HANDLE.test(handle)
}

/** Whether `prefix` is a valid tag prefix or tag name. */
export function isTagUri(prefix: string): boolean {
  return TAG_URI.test(prefix)
}

// The cursor is after `!<`; reads up to `>`.
function readVerbatimTag(cursor: YamlCursor): string {
  const start = cursor.position + 1
  let ch = cursor.advance()
  while (ch !== END && ch !== '>') ch = cursor.advance()
  if (ch === END) cursor.fail('unexpected end of the stream within a verbatim tag')
  const name = cursor.input.slice(start, cursor.position)
  cursor.advance()
  return decodeTagName(cursor, name)
}

// The cursor is after the first `!`; reads `!suffix`, `!!suffix` or `!handle!suffix`.
function readShorthandTag(cursor: YamlCursor): { handle: string, suffix: string } {
  let handle = '!'
  let isNamed = false
  let start = cursor.position
  let ch = cursor.peek()
  if (ch === '!') {
    handle = '!!'
    isNamed = true
    ch = cursor.advance()
    start = cursor.position
  }
  while (ch !== END && !isWhiteSpaceOrLineBreak(ch)) {
    if (ch === '!') {
      if (isNamed) cursor.fail('tag suffix cannot contain exclamation marks')
      handle = cursor.input.slice(start - 1, cursor.position + 1)
      if (!isTagHandle(handle)) cursor.fail('named tag handle cannot contain such characters')
      isNamed = true
      start = cursor.position + 1
    }
    ch = cursor.advance()
  }
  const suffix = cursor.input.slice(start, cursor.position)
  if (FLOW_INDICATORS.test(suffix)) cursor.fail('tag suffix cannot contain flow indicator characters')
  return { handle, suffix }
}

function decodeTagName(cursor: YamlCursor, name: string): string {
  if (name !== '' && !isTagUri(name)) cursor.fail(`tag name cannot contain such characters: ${name}`)
  try {
    return decodeURIComponent(name)
  } catch {
    return cursor.fail(`tag name is malformed: ${name}`)
  }
}
