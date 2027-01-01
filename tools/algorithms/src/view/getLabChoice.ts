import type { LabChoice } from "./LabChoice.ts";

const WHOLE_NUMBER = /^\d+$/u;

/** What the part of an address after its `#` asks for, such as `paths?method=a-star&step=12`. */
export const getLabChoice = (hash: string): LabChoice => {
  const [id = "", search = ""] = hash.replace(/^#/u, "").split("?");
  const { step = "", ...values } = Object.fromEntries(new URLSearchParams(search));
  return { id, values, step: WHOLE_NUMBER.test(step) ? Number(step) : null };
};
