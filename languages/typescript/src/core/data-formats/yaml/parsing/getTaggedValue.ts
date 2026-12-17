import type { JsonValue } from "../../json/JsonValue.js";
import { STANDARD_TAG_PREFIX } from "./constants/index.js";
import { getBooleanScalar } from "./getBooleanScalar.js";
import { getFloatScalar } from "./getFloatScalar.js";
import { getIntegerScalar } from "./getIntegerScalar.js";
import { getNullScalar } from "./getNullScalar.js";
import type { Node } from "./Node.js";
import type { TaggedValue } from "./TaggedValue.js";

/** A standard tag (`!!str`) in its full form (`tag:yaml.org,2002:str`). */
type StandardTag<Name extends string> = `${typeof STANDARD_TAG_PREFIX}${Name}`;
type ScalarTag = StandardTag<"str" | "null" | "bool" | "int" | "float">;
type ScalarResolver = (text: string) => JsonValue | undefined;

// `satisfies` checks each key against STANDARD_TAG_PREFIX, so a typo in a tag fails to compile.
const SCALAR_RESOLVERS = {
  "tag:yaml.org,2002:str": (text) => text,
  "tag:yaml.org,2002:null": getNullScalar,
  "tag:yaml.org,2002:bool": getBooleanScalar,
  "tag:yaml.org,2002:int": (text) => getIntegerScalar(text),
  "tag:yaml.org,2002:float": getFloatScalar,
} as const satisfies Record<ScalarTag, ScalarResolver>;
const SEQUENCE_TAG: StandardTag<"seq"> = `${STANDARD_TAG_PREFIX}seq`;
const MAPPING_TAG: StandardTag<"map"> = `${STANDARD_TAG_PREFIX}map`;

/** The value of a node whose explicit `tag` the core schema knows: str, null, bool, int, float, seq or map. */
export function getTaggedValue(tag: string, node: Node): TaggedValue {
  if (node.kind === "scalar" || node.kind === "empty") return getTaggedScalar(tag, node);
  if (node.kind === "sequence" && tag === SEQUENCE_TAG) return { value: node.value };
  if (node.kind === "mapping" && tag === MAPPING_TAG) return { value: node.value };
  return { error: `unknown ${node.kind} tag !<${tag}>` };
}

function getTaggedScalar(tag: string, node: Extract<Node, { source: string }>): TaggedValue {
  const isEmpty = node.kind === "empty";
  if (isEmpty && tag === SEQUENCE_TAG) return { value: [] };
  if (isEmpty && tag === MAPPING_TAG) return { value: {} };
  if (!isScalarTag(tag)) return { error: `unknown scalar tag !<${tag}>` };
  const value = SCALAR_RESOLVERS[tag](node.source);
  if (value === undefined) return { error: `cannot resolve a node with !<${tag}> explicit tag` };
  return { value };
}

function isScalarTag(tag: string): tag is ScalarTag {
  return Object.hasOwn(SCALAR_RESOLVERS, tag);
}
