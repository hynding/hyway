/**
 * One field of a shape or one word of a choice. `type` is empty when the block gives none;
 * `keys` holds whatever else the field says (`default`, `about`, a language's own spelling),
 * and `fields` what is laid out beneath it as fields of its own: what an event carries.
 */
export interface HywayField {
  readonly name: string;
  readonly type: string;
  readonly keys: Readonly<Record<string, string>>;
  readonly fields: readonly HywayField[];
}
