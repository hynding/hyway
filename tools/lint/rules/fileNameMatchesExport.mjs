/** ESLint rule: a module's file name is the name of the item it exports (`getRampedNumber.ts`). */

import path from "node:path";

const MESSAGE_ID = "fileName";

function getFirstExportedName(node) {
  if (node.declaration?.type === "VariableDeclaration")
    return node.declaration.declarations[0]?.id.name ?? null;
  if (node.declaration?.id) return node.declaration.id.name;
  return node.specifiers?.[0]?.exported.name ?? null;
}

export const fileNameMatchesExport = {
  meta: {
    type: "suggestion",
    docs: { description: "Name a file after the one item it exports." },
    schema: [],
    messages: {
      [MESSAGE_ID]:
        "Name this file '{{expected}}' after its export '{{name}}', or move the export to a file of that name.",
    },
  },
  create(context) {
    const fileName = path.basename(context.filename).replace(/\.[cm]?tsx?$/, "");
    let isChecked = false;
    return {
      ExportNamedDeclaration(node) {
        if (isChecked) return;
        const name = getFirstExportedName(node);
        if (name === null) return;
        isChecked = true;
        if (name === fileName) return;
        context.report({ node, messageId: MESSAGE_ID, data: { name, expected: `${name}.ts` } });
      },
    };
  },
};
