/** ESLint rule: a module's file name is the name of the item it exports (`getRampedNumber.ts`). */

import path from "node:path";

const MESSAGE_ID = "fileName";

/** Every name one `export` statement adds (`export const a = 1, b = 2` adds two). */
function getExportedNames(node) {
  const { declaration } = node;
  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations
      .map((declarator) => declarator.id.name)
      .filter((name) => name !== undefined);
  }
  if (declaration?.id) return [declaration.id.name];
  return node.specifiers.map((specifier) => specifier.exported.name);
}

export const fileNameMatchesExport = {
  meta: {
    type: "suggestion",
    docs: { description: "Name a file after the item it exports." },
    schema: [],
    messages: {
      [MESSAGE_ID]:
        "No export is named after this file. Rename the file to '{{expected}}' after its export '{{name}}', or move the export to a file of that name.",
    },
  },
  create(context) {
    const fileName = path.basename(context.filename).replace(/\.[cm]?tsx?$/, "");
    const exports = [];
    return {
      ExportNamedDeclaration(node) {
        for (const name of getExportedNames(node)) exports.push({ name, node });
      },
      "Program:exit"() {
        const [first] = exports;
        if (first === undefined) return;
        if (exports.some(({ name }) => name === fileName)) return;
        context.report({
          node: first.node,
          messageId: MESSAGE_ID,
          data: { name: first.name, expected: `${first.name}.ts` },
        });
      },
    };
  },
};
