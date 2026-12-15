import { STANDARD_TAG_PREFIX } from './constants.js'
import { getBooleanScalar, getFloatScalar, getIntegerScalar, getNullScalar } from './getResolvedScalar.js'
import type { Node } from './Node.js'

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
export function getTaggedValue(tag: string, node: Node): TaggedValue {
  const { kind } = node
  if (kind === 'scalar' || kind === 'empty') return getTaggedScalar(tag, node)
  if (kind === 'sequence' && tag === SEQUENCE_TAG) return { value: node.value }
  if (kind === 'mapping' && tag === MAPPING_TAG) return { value: node.value }
  return { error: `unknown ${kind} tag !<${tag}>` }
}

function getTaggedScalar(tag: string, node: Node): TaggedValue {
  const isEmpty = node.kind === 'empty'
  if (isEmpty && tag === SEQUENCE_TAG) return { value: [] }
  if (isEmpty && tag === MAPPING_TAG) return { value: {} }
  const resolve = SCALAR_RESOLVERS[tag]
  if (resolve === undefined) return { error: `unknown scalar tag !<${tag}>` }
  const value = resolve(node.source)
  if (value === undefined) return { error: `cannot resolve a node with !<${tag}> explicit tag` }
  return { value }
}
