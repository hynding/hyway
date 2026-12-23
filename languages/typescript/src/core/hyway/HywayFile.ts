import type { HywayItem } from "./HywayItem.js";

/**
 * A hyway file as read: its title and description, its items in order, its scenario blocks
 * as written, and the names each language's layout gives (`names.rust["grid point"]`).
 */
export interface HywayFile {
  readonly title: string;
  readonly description: readonly string[];
  readonly items: readonly HywayItem[];
  readonly scenarios: readonly string[];
  readonly names: Readonly<Record<string, Readonly<Record<string, string>>>>;
}
