/** ESLint rule: no boolean flag parameters; split the function in two or pass a named option instead. */

const MESSAGE_ID = "booleanParameter";

function getParameterName(parameter) {
  const target = parameter.type === "AssignmentPattern" ? parameter.left : parameter;
  return target.type === "Identifier" ? target.name : null;
}

function isBooleanTyped(parameter) {
  const target = parameter.type === "AssignmentPattern" ? parameter.left : parameter;
  if (target.typeAnnotation?.typeAnnotation.type === "TSBooleanKeyword") return true;
  return parameter.type === "AssignmentPattern" && typeof parameter.right.value === "boolean";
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
      for (const parameter of node.params) {
        if (!isBooleanTyped(parameter)) continue;
        context.report({
          node: parameter,
          messageId: MESSAGE_ID,
          data: { name: getParameterName(parameter) ?? "parameter" },
        });
      }
    }
    return {
      FunctionDeclaration: checkParameters,
      FunctionExpression: checkParameters,
      ArrowFunctionExpression: checkParameters,
    };
  },
};
