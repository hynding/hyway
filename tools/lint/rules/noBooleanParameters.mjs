/** ESLint rule: no boolean flag parameters; split the function in two or pass a named option instead. */

const MESSAGE_ID = "booleanParameter";

/** Type nodes that may sit beside `boolean` in a flag's union (`flag?: boolean | undefined`). */
const NULLISH_TYPES = new Set(["TSUndefinedKeyword", "TSNullKeyword"]);

function isBooleanLiteralType(typeNode) {
  return typeNode.type === "TSLiteralType" && typeof typeNode.literal.value === "boolean";
}

/** True for `boolean`, `true | false`, and either with `undefined` or `null` beside it. */
function isBooleanType(typeNode) {
  if (typeNode.type === "TSBooleanKeyword") return true;
  if (typeNode.type !== "TSUnionType") return false;
  const members = typeNode.types.filter((member) => !NULLISH_TYPES.has(member.type));
  if (members.length === 0) return false;
  if (members.every((member) => member.type === "TSBooleanKeyword")) return true;
  return members.every(isBooleanLiteralType);
}

function getTarget(parameter) {
  if (parameter.type === "AssignmentPattern") return parameter.left;
  if (parameter.type === "TSParameterProperty") return getTarget(parameter.parameter);
  return parameter;
}

function isBooleanTyped(parameter) {
  const typeNode = getTarget(parameter).typeAnnotation?.typeAnnotation;
  if (typeNode !== undefined) return isBooleanType(typeNode);
  return parameter.type === "AssignmentPattern" && typeof parameter.right.value === "boolean";
}

function getParameterName(parameter) {
  const target = getTarget(parameter);
  return target.type === "Identifier" ? target.name : "parameter";
}

/** A setter takes exactly one value by definition, so a boolean setter is not a flag. */
function isSetter(node) {
  return node.parent?.type === "MethodDefinition" && node.parent.kind === "set";
}

export const noBooleanParameters = {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow boolean flag parameters." },
    schema: [],
    messages: {
      [MESSAGE_ID]:
        "'{{name}}' is a boolean flag parameter. Split the function into two that each do one thing, or take an options object.",
    },
  },
  create(context) {
    function checkParameters(node) {
      if (isSetter(node)) return;
      for (const parameter of node.params) {
        if (!isBooleanTyped(parameter)) continue;
        context.report({
          node: parameter,
          messageId: MESSAGE_ID,
          data: { name: getParameterName(parameter) },
        });
      }
    }
    return {
      FunctionDeclaration: checkParameters,
      FunctionExpression: checkParameters,
      ArrowFunctionExpression: checkParameters,
      TSDeclareFunction: checkParameters,
      TSEmptyBodyFunctionExpression: checkParameters,
      TSMethodSignature: checkParameters,
    };
  },
};
