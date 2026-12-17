import fs from "fs";
import path from "path";
import type { GenerateIndexFilesOptions } from "./GenerateIndexFilesOptions.js";

/** What every index file in one run is built from. */
interface IndexFileSettings {
  extension: string;
  exportExtension: string;
  extraExtensions: readonly string[];
  shouldKeepExtension: boolean;
}

/** Whether `file` in `directory` gets an export line: a source file, an extra extension, or a folder with an index file. */
const isExported = (directory: string, file: string, settings: IndexFileSettings): boolean => {
  const indexFile = `index${settings.extension}`;
  if (file === indexFile) return false;
  if (file.endsWith(settings.extension) || settings.extraExtensions.includes(path.extname(file))) {
    return true;
  }
  const filePath = path.join(directory, file);
  return fs.lstatSync(filePath).isDirectory() && fs.existsSync(path.join(filePath, indexFile));
};

/** Writes `directory`'s index file, re-exporting each exported file, unless there is nothing to export. */
const writeIndexFile = (directory: string, settings: IndexFileSettings): void => {
  const exports = fs
    .readdirSync(directory)
    .sort()
    .filter((file) => isExported(directory, file, settings))
    .map((file) => {
      const importPath = file.replace(
        settings.extension,
        settings.shouldKeepExtension ? settings.exportExtension : "",
      );
      return `export * from './${importPath}';`;
    })
    .join("\n");
  if (exports !== "") {
    fs.writeFileSync(path.join(directory, `index${settings.extension}`), exports);
  }
};

/**
 * Writes an index file in every folder under `srcPath`, deepest first, re-exporting its `language`
 * source files and the subfolders that got an index file. A folder with nothing to export gets none.
 */
export const generateIndexFiles = (
  srcPath: string,
  language: "ts" | "js" = "ts",
  options: GenerateIndexFilesOptions = {},
): void => {
  const extension = `.${language}`;
  const settings: IndexFileSettings = {
    extension,
    exportExtension: options.exportExtension ?? extension,
    extraExtensions: options.includeFileExtensions ?? [],
    shouldKeepExtension: options.includeFileExtensionInExportPath ?? false,
  };
  const walkDirectory = (currentPath: string): void => {
    fs.readdirSync(currentPath)
      .filter((entry) => fs.statSync(path.join(currentPath, entry)).isDirectory())
      .forEach((folder) => {
        walkDirectory(path.join(currentPath, folder));
      });
    writeIndexFile(currentPath, settings);
  };
  walkDirectory(srcPath);
};
