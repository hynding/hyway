// What a game's written-out test files import from `@cucumber/cucumber`, for a browser.
import { stepBook } from "./stepBook.ts";

export { World } from "./World.ts";
export const { addStep: Given, addStep: When, addStep: Then, setWorldConstructor } = stepBook;
