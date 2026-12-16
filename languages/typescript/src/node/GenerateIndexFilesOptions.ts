/** How `generateIndexFiles` writes each export line. */
export interface GenerateIndexFilesOptions {
  /** Keeps the file extension in export paths, as `exportExtension`; off by default. */
  includeFileExtensionInExportPath?: boolean;
  /** More extensions, such as `.json`, whose files get export lines too. */
  includeFileExtensions?: string[];
  /** The extension export paths use; defaults to the language's. */
  exportExtension?: string;
}
