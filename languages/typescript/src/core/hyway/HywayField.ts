/**
 * One field of a shape or one word of a choice. `type` is empty when the block gives none;
 * `keys` holds whatever else the field says (`default`, `about`, a language's own spelling).
 */
export interface HywayField {
  readonly name: string;
  readonly type: string;
  readonly keys: Readonly<Record<string, string>>;
}
