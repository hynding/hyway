const TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;

/** Whether `handle` is a valid `%TAG` handle: `!`, `!!` or `!name!`. */
export function isTagHandle(handle: string): boolean {
  return TAG_HANDLE.test(handle);
}
