import assert from "assert";
import { Then } from "@cucumber/cucumber";
import { isCamelCased } from "@/core/patterns/naming-conventions/isCamelCased";
import { isHyphenated } from "@/core/patterns/naming-conventions/isHyphenated";
import { isPascalCased } from "@/core/patterns/naming-conventions/isPascalCased";
import { isUpperCased } from "@/core/patterns/naming-conventions/isUpperCased";
import { toCamelCase } from "@/core/patterns/naming-conventions/toCamelCase";
import { toHyphenated } from "@/core/patterns/naming-conventions/toHyphenated";
import { toPascalCase } from "@/core/patterns/naming-conventions/toPascalCase";
import { toUpperCase } from "@/core/patterns/naming-conventions/toUpperCase";

/** Canonical yes/no words. */
const isYes = (word: string): boolean => word === "yes";

Then(
  "{string} should be {word} camel cased, {word} pascal cased, {word} hyphenated and {word} upper cased",
  function (name: string, camel: string, pascal: string, hyphenated: string, upper: string) {
    assert.deepStrictEqual(
      [isCamelCased(name), isPascalCased(name), isHyphenated(name), isUpperCased(name)],
      [isYes(camel), isYes(pascal), isYes(hyphenated), isYes(upper)],
    );
  },
);

Then(
  "{string} should convert to {string}, {string}, {string} and {string}",
  function (name: string, camel: string, pascal: string, hyphenated: string, upper: string) {
    assert.deepStrictEqual(
      [toCamelCase(name), toPascalCase(name), toHyphenated(name), toUpperCase(name)],
      [camel, pascal, hyphenated, upper],
    );
  },
);
