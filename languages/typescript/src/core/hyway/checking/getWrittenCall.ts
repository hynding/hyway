import type { HywayExport } from "../HywayExport.js";
import { getPlainCaptures } from "../parsing/getPlainCaptures.js";
import { getTopLevelParts } from "./getTopLevelParts.js";

/** How a wrapping calls its export: by which name, and with which of its inputs, borrowed or whole. */
interface WrittenCall {
  readonly path: string;
  readonly inputs: readonly { readonly name: string; readonly isBorrowed: boolean }[];
}

const CALL = /^([\w:]+)\((.*)\)$/;
const INPUT = /^(&?)_([^_]+)_$/;

/**
 * The call that a wrapping's `called as` line writes, or the one its export gets without
 * such a line: its name with the wrapping's `inputs` in order. Null for a line that does more
 * than hand the inputs over, whose call only the compiler can judge.
 */
export function getWrittenCall(
  { name, calledAs }: HywayExport,
  inputs: readonly string[],
): WrittenCall | null {
  if (calledAs === null) {
    return { path: name, inputs: inputs.map((input) => ({ name: input, isBorrowed: false })) };
  }
  const [path = "", handed = ""] = getPlainCaptures(CALL, calledAs) ?? [];
  const parts = getTopLevelParts(handed, ",").filter((part) => part !== "");
  const read = parts.flatMap((part) => {
    const [borrow = "", input = ""] = getPlainCaptures(INPUT, part) ?? [];
    return input === "" ? [] : [{ name: input, isBorrowed: borrow !== "" }];
  });
  return path === "" || read.length < parts.length ? null : { path, inputs: read };
}
