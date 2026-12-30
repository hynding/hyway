import {
  type Expression,
  ExpressionFactory,
  ParameterTypeRegistry,
} from "@cucumber/cucumber-expressions";
import { World } from "./World.ts";

/** What a step does: it runs on the scenario's world, with the values its text holds. */
export type StepAction = (this: World, ...values: never[]) => unknown;

/** A step's text as an expression, and what it does. */
export interface StepDefinition {
  readonly expression: Expression;
  readonly action: StepAction;
}

const expressions = new ExpressionFactory(new ParameterTypeRegistry());
const definitions: StepDefinition[] = [];
let createWorld = (): World => new World();

/** The steps and the world that a game's written-out test files bring as they load. */
export const stepBook = {
  definitions: definitions as readonly StepDefinition[],
  addStep: (pattern: string | RegExp, action: StepAction): void => {
    definitions.push({ expression: expressions.createExpression(pattern), action });
  },
  setWorldConstructor: (kind: new () => World): void => {
    createWorld = () => new kind();
  },
  createWorld: (): World => createWorld(),
};
