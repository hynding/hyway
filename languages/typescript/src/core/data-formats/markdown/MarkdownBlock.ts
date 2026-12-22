/**
 * One block of a Markdown document, with the 1-based line it starts on.
 * A heading's `level` is 1 to 6. A paragraph's `text` keeps its line breaks. A code block's
 * `text` has its indentation or fences removed; `fence` is null for an indented block and
 * `language` is the word after an opening fence, if any.
 */
export type MarkdownBlock =
  | {
      readonly kind: "heading";
      readonly line: number;
      readonly level: number;
      readonly text: string;
    }
  | { readonly kind: "paragraph"; readonly line: number; readonly text: string }
  | {
      readonly kind: "code";
      readonly line: number;
      readonly text: string;
      readonly fence: string | null;
      readonly language: string | null;
    };
