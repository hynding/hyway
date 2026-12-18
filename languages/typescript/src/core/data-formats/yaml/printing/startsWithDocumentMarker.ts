const DOCUMENT_MARKER = /^(?:---|\.\.\.)(?=$|[ \t\n\r])/;

/** Whether `text` is a document marker (`---` or `...`) at its start. */
export function startsWithDocumentMarker(text: string): boolean {
  return DOCUMENT_MARKER.test(text);
}
