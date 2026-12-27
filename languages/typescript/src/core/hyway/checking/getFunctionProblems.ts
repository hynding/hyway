import type { HywayExport } from "../HywayExport.js";
import type { HywayItem } from "../HywayItem.js";
import { typeNames } from "../writing/typeNames.js";
import type { CheckedLanguage } from "./CheckedLanguage.js";
import { getDialectType } from "./getDialectType.js";
import { getOwnType } from "./getOwnType.js";
import { getWrittenCall } from "./getWrittenCall.js";
import type { HywaySignature } from "./HywaySignature.js";

const SEPARATOR = "::";
/** What a constructor gives: the type it is declared in, which the wrapping calls by its trait. */
const OWN_TYPE = "Self";
const BORROW = /^&(?!mut )/;

type WrittenInput = NonNullable<ReturnType<typeof getWrittenCall>>["inputs"][number];
type DeclaredInput = HywaySignature["inputs"][number];

/** A wrapped function: its wrapping, how its language reaches it, and that language. */
interface WrappedFunction {
  readonly item: HywayItem;
  readonly wrapped: HywayExport;
  readonly checked: CheckedLanguage;
}

/** What is wrong with the input the wrapping hands over as `written` at `place`. */
const getInputProblems = (
  { item, wrapped, checked }: WrappedFunction,
  written: WrittenInput,
  { declared, place }: { declared: DeclaredInput; place: number },
): string[] => {
  const { dialect } = checked;
  const { name } = wrapped;
  const type = item.inputs.find((input) => input.name === written.name)?.type ?? "";
  const expectedName = dialect.getInputName(written.name, type);
  if (declared.name !== null && declared.name !== expectedName) {
    return [`input ${place + 1} of ${name} is ${declared.name}, not ${expectedName}`];
  }
  const own = wrapped.taking[written.name];
  const taken = own === undefined ? getDialectType(type, checked) : getOwnType(own);
  const [actual, expected] = [declared.type, taken].map(dialect.getPlainInputType);
  if (actual !== expected) {
    return [`${name} takes ${expectedName} as ${declared.type}, not ${taken}`];
  }
  const isBorrowed = BORROW.test(declared.type);
  if (isBorrowed === written.isBorrowed) return [];
  return isBorrowed
    ? [`${name} borrows ${expectedName}, so its call needs &_${written.name}_`]
    : [`${name} takes ${expectedName} whole, so its call needs _${written.name}_`];
};

const getProvidedProblems = (
  { item, wrapped, checked }: WrappedFunction,
  provides: string,
): string[] => {
  const type = item.provides ?? typeNames.yesOrNo;
  const expected =
    wrapped.provides === null ? getDialectType(type, checked) : getOwnType(wrapped.provides);
  if (provides === OWN_TYPE || provides === expected) return [];
  return [`${wrapped.name} gives ${provides}, not ${expected}`];
};

/**
 * Where a wrapped function and its declaration in `code` part ways: the name it is called
 * by, its inputs' number, names, order and types, whether each is borrowed, and what it
 * gives. An input whose name differs is not looked at further.
 */
export function getFunctionProblems(subject: WrappedFunction, code: string): string[] {
  const { item, wrapped, checked } = subject;
  const { name } = wrapped;
  const inputs = item.inputs.map((input) => input.name);
  const call = getWrittenCall(wrapped, inputs);
  const path = (call?.path ?? name).split(SEPARATOR);
  if (path[0] !== name) return [`${name} is called as ${path.join(SEPARATOR)}`];
  const signature = checked.dialect.findSignature(code, path.at(-1) ?? name);
  if (signature === null) return [`${name} is not declared as a function`];
  const provided = getProvidedProblems(subject, signature.provides);
  if (call === null) return provided;
  if (call.inputs.length !== signature.inputs.length) {
    const names = signature.inputs.map((input) => input.name ?? input.type).join(", ");
    const count = signature.inputs.length;
    return [`${name} takes ${count} inputs (${names}), not ${call.inputs.length}`];
  }
  const taken = signature.inputs.flatMap((declared, place) => {
    const written = call.inputs[place];
    return written === undefined ? [] : getInputProblems(subject, written, { declared, place });
  });
  return [...taken, ...provided];
}
