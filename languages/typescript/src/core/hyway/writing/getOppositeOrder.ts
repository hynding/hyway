import type { HywayExpression } from "../HywayExpression.js";

type Order = Exclude<Extract<HywayExpression, { kind: "compare" }>["operator"], "is about">;

const OPPOSITES: Readonly<Record<Order, Order>> = { "<": ">=", "<=": ">", ">": "<=", ">=": "<" };

/** The order that holds exactly when `order` does not: `<` for `>=`. */
export function getOppositeOrder(order: Order): Order {
  return OPPOSITES[order];
}
