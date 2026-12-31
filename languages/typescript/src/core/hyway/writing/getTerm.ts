import { isOneTerm } from "./isOneTerm.js";

/** `code` as one term, in either language: in parentheses where it is not one as it stands. */
export const getTerm = (code: string): string => (isOneTerm(code) ? code : `(${code})`);
