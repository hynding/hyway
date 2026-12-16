import type { JsonValue } from '../../json/JsonValue.js'

/**
 * Most values and string characters that aliases may expand to in one document, so a small
 * document of nested aliases ("billion laughs") fails instead of exhausting memory once the
 * value is copied, written as JSON or dumped.
 */
const MAX_ALIAS_EXPANSION = 1_000_000

/** Where a checkpoint was taken. */
export interface Checkpoint {
  readonly journalLength: number
  readonly expansion: number
}

/** An anchor set during a lookahead, with the value it replaced when there was one. */
type JournalEntry = { name: string, replaced: JsonValue } | { name: string }

/**
 * The anchored values of one document. A checkpoint lets a lookahead that fails undo the
 * anchors and alias expansions it read, without copying every anchor.
 */
export class Anchors {
  private readonly values = new Map<string, JsonValue>()
  /** Each anchor set since the oldest open checkpoint. */
  private readonly journal: JournalEntry[] = []
  private openCheckpoints = 0
  private expansion = 0

  set(name: string, value: JsonValue): void {
    if (this.openCheckpoints > 0) {
      const replaced = this.values.get(name)
      this.journal.push(replaced === undefined ? { name } : { name, replaced })
    }
    this.values.set(name, value)
  }

  /** The value anchored as `name`, or the message that says why there is none. */
  expand(name: string): { value: JsonValue } | { error: string } {
    const value = this.values.get(name)
    if (value === undefined) return { error: `unidentified alias "${name}"` }
    this.expansion += getExpansionSize(value, MAX_ALIAS_EXPANSION - this.expansion)
    if (this.expansion > MAX_ALIAS_EXPANSION) {
      return { error: `aliases expand beyond ${MAX_ALIAS_EXPANSION} values and characters` }
    }
    return { value }
  }

  checkpoint(): Checkpoint {
    this.openCheckpoints += 1
    return { journalLength: this.journal.length, expansion: this.expansion }
  }

  /** Keeps what was read since the last checkpoint. */
  commit(): void {
    this.closeCheckpoint()
  }

  /** Undoes the anchors and expansions read since `checkpoint`. */
  rollBack(checkpoint: Checkpoint): void {
    for (const entry of this.journal.splice(checkpoint.journalLength).reverse()) {
      if ('replaced' in entry) this.values.set(entry.name, entry.replaced)
      else this.values.delete(entry.name)
    }
    this.expansion = checkpoint.expansion
    this.closeCheckpoint()
  }

  private closeCheckpoint(): void {
    this.openCheckpoints -= 1
    if (this.openCheckpoints === 0) this.journal.length = 0
  }
}

// One per value plus the length of every string and key, counted only until it passes `limit`.
// Aliased values are shared, so the count walks what a copy would hold.
function getExpansionSize(value: JsonValue, limit: number): number {
  let size = 0
  const pending: JsonValue[] = [value]
  while (pending.length > 0 && size <= limit) {
    const next = pending.pop() ?? null
    size += 1
    if (typeof next === 'string') {
      size += next.length
    } else if (Array.isArray(next)) {
      for (const item of next) pending.push(item)
    } else if (typeof next === 'object' && next !== null) {
      for (const [key, entry] of Object.entries(next)) {
        size += key.length
        pending.push(entry)
      }
    }
  }
  return size
}
