import type { HywayScope } from "./HywayScope.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

/** How TypeScript names the type of what a function is handed or gives, whose lists may be for reading alone. */
export const getTypeScriptHandedType = (
  { hasReadonlyLists }: HywayScope,
  expressions: TypeScriptExpressions,
  type: string,
): string => {
  const isReadonly = hasReadonlyLists === true && typeNames.isList(type);
  return `${isReadonly ? "readonly " : ""}${expressions.getTypeName(type)}`;
};
