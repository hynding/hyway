/** Local ESLint plugin for hyway's own conventions (AGENTS.md) that no published rule covers. */

import { fileNameMatchesExport } from "./rules/fileNameMatchesExport.mjs";
import { noBooleanParameters } from "./rules/noBooleanParameters.mjs";
import { oneExportPerFile } from "./rules/oneExportPerFile.mjs";

export const hywayPlugin = {
  meta: { name: "hyway" },
  rules: {
    "file-name-matches-export": fileNameMatchesExport,
    "no-boolean-parameters": noBooleanParameters,
    "one-export-per-file": oneExportPerFile,
  },
};
