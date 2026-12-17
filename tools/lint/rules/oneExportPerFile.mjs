/** ESLint rule: a module exports exactly one item, so each file is one findable, testable unit. */

const MESSAGE_ID = "oneExport";

/** Names declared by one `export` statement (`export const a = 1, b = 2` declares two). */
function getExportedNames(node) {
  if (node.type === "ExportDefaultDeclaration") return ["default"];
  if (node.type === "ExportAllDeclaration") return [];
  if (node.declaration) return getDeclaredNames(node.declaration);
  return node.specifiers.map((specifier) => specifier.exported.name);
}

function getDeclaredNames(declaration) {
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations.map((declarator) => declarator.id.name);
  }
  return declaration.id ? [declaration.id.name] : [];
}

function isOverloadSignature(node) {
  return node.declaration?.type === "TSDeclareFunction";
}

export const oneExportPerFile = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Allow one exported item per file (overloads and deprecated aliases count once).",
    },
    schema: [],
    messages: {
      [MESSAGE_ID]:
        "Export one item per file. Move '{{name}}' to its own file named after it and re-export it from the folder's index.ts.",
    },
  },
  create(context) {
    const seen = new Set();
    const exports = [];
    return {
      "ExportNamedDeclaration, ExportDefaultDeclaration"(node) {
        if (isOverloadSignature(node)) return;
        for (const name of getExportedNames(node)) {
          if (seen.has(name)) continue;
          seen.add(name);
          exports.push({ name, node });
        }
      },
      "Program:exit"() {
        for (const { name, node } of exports.slice(1)) {
          context.report({ node, messageId: MESSAGE_ID, data: { name } });
        }
      },
    };
  },
};
