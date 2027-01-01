/** Remembers what each step comes to, so that going back and forth works nothing out again. */
export const createStepMemory = <T>(getResult: (step: number) => T): ((step: number) => T) => {
  const results = new Map<number, { readonly result: T }>();
  return (step) => {
    const known = results.get(step) ?? { result: getResult(step) };
    results.set(step, known);
    return known.result;
  };
};
