import type { JsonOptions } from '@/core/data-formats/json/JsonOptions'
import type { YamlOptions } from '@/core/data-formats/yaml/YamlOptions'

const NUMBERS: Readonly<Record<string, number>> = { infinity: Infinity, '-infinity': -Infinity, nan: NaN }

/** A number from its canonical word: "infinity", "-infinity", "nan" or digits. */
export function parseNumber(word: string): number {
  return NUMBERS[word] ?? Number(word)
}

/** Options for writing YAML from a two-column table of canonical option names. */
export function parseYamlOptions(rows: [string, string][]): YamlOptions {
  return rows.reduce<YamlOptions>((options, [name, value]) => {
    if (name === 'indent') return { ...options, indent: Number(value) }
    if (name === 'sort keys') return { ...options, sortKeys: value === 'true' }
    if (name === 'line width') return { ...options, lineWidth: Number(value) }
    throw new Error(`unknown yaml option "${name}"`)
  }, {})
}

/** Options for writing JSON from a two-column table of canonical option names. */
export function parseJsonOptions(rows: [string, string][]): JsonOptions {
  return rows.reduce<JsonOptions>((options, [name, value]) => {
    if (name === 'indent') return { ...options, indent: Number(value) }
    throw new Error(`unknown json option "${name}"`)
  }, {})
}
