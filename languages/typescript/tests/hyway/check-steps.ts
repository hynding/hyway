import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getHywayWrappingProblems } from "@/core/hyway/getHywayWrappingProblems";
import type { LibraryWorld } from "../world";

const RANDOM = `# random (@)

    Wraps
        In typescript, written as () => number
        In rust, Rng from hyway_core::random
            written as &mut impl Rng
`;

Given("the hyway wrapping of random", function (this: LibraryWorld) {
  this.hyway.wrappings.push(RANDOM);
});

Given(
  "the {word} export {string} is:",
  function (this: LibraryWorld, language: string, name: string, text: string) {
    this.hyway.exports.set(`${language} ${name}`, text);
  },
);

When("I check the hyway wrapping", function (this: LibraryWorld) {
  const { wrappings, maps, exports } = this.hyway;
  const [problems = []] = getHywayWrappingProblems(
    wrappings,
    maps,
    (language, _module, name) => exports.get(`${language} ${name}`) ?? null,
  );
  this.hyway.problems = problems;
});

Then("the wrapping should have no problems", function (this: LibraryWorld) {
  assert.deepEqual(this.hyway.problems, []);
});

Then("the wrapping's problems should be", function (this: LibraryWorld, text: string) {
  assert.equal(this.hyway.problems.join("\n"), text);
});
