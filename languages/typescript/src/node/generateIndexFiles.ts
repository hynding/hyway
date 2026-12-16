import fs from "fs";
import path from "path";

const LANGUAGE_MAP = {
  ts: {
    name: "TypeScript",
    extension: "ts",
  },
  js: {
    name: "JavaScript",
    extension: "js",
  },
};

type GenerateIndexFilesOptionsMode =
  | "replace" // replace existing index files if it exists
  | "append" // append to existing index files if it exists
  | "skip"; // skip creating index files if they already exist

type GenerateIndexFilesOptionsReplaceRule =
  undefined | "timestamp" | ((filename: string) => string);

export interface GenerateIndexFilesOptions {
  mode?: GenerateIndexFilesOptionsMode;
  includeFileExtensionInExportPath?: boolean;
  includeChildExports?: boolean; // whether to include exports from child directories
  includeFileExtensions?: string[];
  excludeFolderNames?: string[];
  excludeFileNames?: string[];
  depth?: number;
  replaceRule?: GenerateIndexFilesOptionsReplaceRule;
  exportExtension?: string; // extension to use for the generated index file
}

export const getDefaultGenerateIndexFilesOptions = (): GenerateIndexFilesOptions => ({
  mode: "append",
  includeFileExtensionInExportPath: false,
  includeChildExports: true,
  includeFileExtensions: [],
  excludeFolderNames: [],
  excludeFileNames: [],
  depth: -1,
});

/** What every index file in one run is built from. */
interface IndexFileSettings {
  extension: string;
  exportExtension: string;
  extraExtensions: readonly string[];
  shouldKeepExtension: boolean;
}

/** Whether `file` in `directory` gets an export line: a source file, an extra extension, or a folder. */
const isExported = (directory: string, file: string, settings: IndexFileSettings): boolean =>
  file !== `index${settings.extension}` &&
  (file.endsWith(settings.extension) ||
    settings.extraExtensions.includes(path.extname(file)) ||
    fs.lstatSync(path.join(directory, file)).isDirectory());

/** Writes `directory`'s index file, re-exporting each exported file, unless there is nothing to export. */
const writeIndexFile = (directory: string, settings: IndexFileSettings): void => {
  const exports = fs
    .readdirSync(directory)
    .filter((file) => isExported(directory, file, settings))
    .map((file) => {
      const relativePath = path.relative(directory, path.join(directory, file));
      const importPath = relativePath.replace(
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

export const generateIndexFiles = (
  srcPath: string,
  language: keyof typeof LANGUAGE_MAP = "ts",
  overrides: GenerateIndexFilesOptions = getDefaultGenerateIndexFilesOptions(),
): boolean => {
  const options = { ...getDefaultGenerateIndexFilesOptions(), ...overrides };
  const extension = `.${LANGUAGE_MAP[language].extension}`;
  const settings: IndexFileSettings = {
    extension,
    exportExtension: options.exportExtension ?? extension,
    extraExtensions: options.includeFileExtensions ?? [],
    shouldKeepExtension: options.includeFileExtensionInExportPath ?? false,
  };
  const walkDirectory = (currentPath: string): void => {
    const folders = fs
      .readdirSync(currentPath)
      .filter((entry) => fs.statSync(path.join(currentPath, entry)).isDirectory());
    for (const folder of folders) {
      walkDirectory(path.join(currentPath, folder));
    }
    writeIndexFile(currentPath, settings);
  };

  walkDirectory(srcPath);
  return true;
};
