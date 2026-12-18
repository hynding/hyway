const TAG_URI = /^(?:!|[^,[\]{}])(?:%[0-9a-f]{2}|[0-9a-z\-#;/?:@&=+$,_.!~*'()[\]])*$/i;

/** Whether `prefix` is a valid tag prefix or tag name. */
export function isTagUri(prefix: string): boolean {
  return TAG_URI.test(prefix);
}
