import type { HywayExpression } from "../HywayExpression.js";

type Order = Extract<HywayExpression, { kind: "compare" }>["operator"];

const OPPOSITES: Readonly<Record<Order, Order>> = { "<": ">=", "<=": ">", ">": "<=", ">=": "<" };

/** The order that holds exactly when `order` does not: `<` for `>=`. */
export function getOppositeOrder(order: Order): Order {
  return OPPOSITES[order];
}
