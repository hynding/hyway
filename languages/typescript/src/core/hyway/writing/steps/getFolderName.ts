const NOT_A_WORD = /[^a-z0-9]+/g;

/** A title as a folder or file is named: lowercase, with hyphens for all but letters and digits. */
export function getFolderName(title: string): string {
  return title.toLowerCase().replace(NOT_A_WORD, "-");
}
