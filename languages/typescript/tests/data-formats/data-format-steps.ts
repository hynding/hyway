import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DataTable } from "@cucumber/cucumber";
import type { JsonValue } from "@/core/data-formats/json/JsonValue";
import { getJsonFromYaml } from "@/core/data-formats/yaml/getJsonFromYaml";
import { getParsedYaml } from "@/core/data-formats/yaml/getParsedYaml";
import { getYamlFromJson } from "@/core/data-formats/yaml/getYamlFromJson";
import { getYamlText } from "@/core/data-formats/yaml/getYamlText";
import type { LibraryWorld } from "../world";
import { getFrozen, parseJsonOptions, parseNumber, parseShape, parseYamlOptions } from "./parsing";
import { attempt, getError, getValue } from "./world";

// JSON in a scenario is always valid, so it parses to a JSON value.
const parseJson = (json: string): JsonValue => JSON.parse(json) as JsonValue;

Given("the options", function (this: LibraryWorld, table: DataTable) {
  this.dataFormats.options = table.raw() as [string, string][];
});

When(/^I parse the yaml (.+)$/, function (this: LibraryWorld, yaml: string) {
  attempt(this.dataFormats, () => getParsedYaml(yaml));
});

When("I parse the yaml:", function (this: LibraryWorld, yaml: string) {
  attempt(this.dataFormats, () => getParsedYaml(yaml));
});

When(
  "I read {string} from the yaml:",
  function (this: LibraryWorld, description: string, yaml: string) {
    attempt(this.dataFormats, () => getParsedYaml(yaml, parseShape(description)));
  },
);

When("I write the frozen json as yaml:", function (this: LibraryWorld, json: string) {
  const options = parseYamlOptions(this.dataFormats.options);
  attempt(this.dataFormats, () => getYamlText(getFrozen(parseJson(json)), options));
});

When(/^I write the json (.+) as yaml$/, function (this: LibraryWorld, json: string) {
  const options = parseYamlOptions(this.dataFormats.options);
  attempt(this.dataFormats, () => getYamlText(parseJson(json), options));
});

When("I write the json as yaml:", function (this: LibraryWorld, json: string) {
  const options = parseYamlOptions(this.dataFormats.options);
  attempt(this.dataFormats, () => getYamlText(parseJson(json), options));
});

When("I convert the yaml to json:", function (this: LibraryWorld, yaml: string) {
  const options = parseJsonOptions(this.dataFormats.options);
  attempt(this.dataFormats, () => getJsonFromYaml(yaml, options));
});

When("I convert the json to yaml:", function (this: LibraryWorld, json: string) {
  const options = parseYamlOptions(this.dataFormats.options);
  attempt(this.dataFormats, () => getYamlFromJson(json, options));
});

Then(/^the parsed value should be the json (.+)$/, function (this: LibraryWorld, json: string) {
  assert.strictEqual(JSON.stringify(getValue(this.dataFormats)), JSON.stringify(parseJson(json)));
});

Then("the parsed value should be:", function (this: LibraryWorld, json: string) {
  assert.strictEqual(JSON.stringify(getValue(this.dataFormats)), JSON.stringify(parseJson(json)));
});

Then(/^the parsed value should be the number (.+)$/, function (this: LibraryWorld, word: string) {
  const value = getValue(this.dataFormats);
  assert.ok(Object.is(value, parseNumber(word)), `expected ${word}, got ${String(value)}`);
});

// Written YAML ends with a line break, which a scenario's text leaves out.
Then(/^the yaml should be (.+)$/, function (this: LibraryWorld, yaml: string) {
  assert.strictEqual(getValue(this.dataFormats), `${yaml}\n`);
});

Then("the yaml should be:", function (this: LibraryWorld, yaml: string) {
  assert.strictEqual(getValue(this.dataFormats), `${yaml}\n`);
});

Then("the json should be:", function (this: LibraryWorld, json: string) {
  assert.strictEqual(getValue(this.dataFormats), json);
});

// A regular expression, because messages can quote names ("unidentified alias "x"").
Then(/^it should fail with "(.*)"$/, function (this: LibraryWorld, message: string) {
  assert.strictEqual(getError(this.dataFormats).message, message);
});

Then("it should fail", function (this: LibraryWorld) {
  getError(this.dataFormats);
});
