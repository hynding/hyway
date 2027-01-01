/** The name of what a source file holds: its own, without folders. */
export const getSourceName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
