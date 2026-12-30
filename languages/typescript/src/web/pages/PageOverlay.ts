/** What covers a game's board while it is not being played. */
export interface PageOverlay {
  /** Where the overlay's picture is loaded from, when it has one. */
  readonly url?: string;
  readonly text: string;
  /** A smaller line under the text. */
  readonly detail?: string;
  /** The button under the text, when there is something to do from here. */
  readonly button?: { readonly label: string; press(): void };
}
