/** Which association rules are worth giving. Every option is optional. */
export interface AssociationOptions {
  /** The least share of the baskets a rule holds in, above 0. Default 0.1. */
  readonly minSupport?: number;
  /** The least confidence. Default 0.5. */
  readonly minConfidence?: number;
}
