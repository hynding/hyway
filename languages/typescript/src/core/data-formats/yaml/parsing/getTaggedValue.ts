import { STANDARD_TAG_PREFIX } from './constants.js'
import { getBooleanScalar, getFloatScalar, getIntegerScalar, getNullScalar } from './getResolvedScalar.js'
import type { NodeKind } from './NodeKind.js'

type ScalarResolver = (text: string) => null | boolean | number | string | undefined

const SCALAR_RESOLVERS: Readonly<Record<string, ScalarResolver>> = {
  [`${STANDARD_TAG_PREFIX}str`]: text => text,
  [`${STANDARD_TAG_PREFIX}null`]: getNullScalar,
  [`${STANDARD_TAG_PREFIX}bool`]: getBooleanScalar,
  [`${STANDARD_TAG_PREFIX}int`]: text => getIntegerScalar(text),
  [`${STANDARD_TAG_PREFIX}float`]: getFloatScalar,
}
const SEQUENCE_TAG = `${STANDARD_TAG_PREFIX}seq`
const MAPPING_TAG = `${STANDARD_TAG_PREFIX}map`

/** A node with an explicit tag, or the error message that says why the tag does not fit. */
export type TaggedValue = { value: unknown } | { error: string }

/** The value of a node whose explicit `tag` the core schema knows: str, null, bool, int, float, seq or map. */
export function getTaggedValue(tag: string, kind: NodeKind, content: { value: unknown, source: string }): TaggedValue {
  if (kind === 'scalar' || kind === 'empty') return getTaggedScalar(tag, kind, content.source)
  if (kind === 'sequence' && tag === SEQUENCE_TAG) return { value: content.value }
  if (kind === 'mapping' && tag === MAPPING_TAG) return { value: content.value }
  return { error: `unknown ${kind} tag !<${tag}>` }
}

function getTaggedScalar(tag: string, kind: NodeKind, source: string): TaggedValue {
  if (kind === 'empty' && tag === SEQUENCE_TAG) return { value: [] }
  if (kind === 'empty' && tag === MAPPING_TAG) return { value: {} }
  const resolve = SCALAR_RESOLVERS[tag]
  if (resolve === undefined) return { error: `unknown scalar tag !<${tag}>` }
  const value = resolve(source)
  if (value === undefined) return { error: `cannot resolve a node with !<${tag}> explicit tag` }
  return { value }
}
