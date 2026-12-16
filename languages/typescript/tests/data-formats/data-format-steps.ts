import assert from 'assert'
import { Given, Then, When } from '@cucumber/cucumber'
import type { DataTable } from '@cucumber/cucumber'
import type { JsonValue } from '@/core/data-formats/json/JsonValue'
import { getJsonFromYaml } from '@/core/data-formats/yaml/getJsonFromYaml'
import { getParsedYaml } from '@/core/data-formats/yaml/getParsedYaml'
import { getYamlFromJson } from '@/core/data-formats/yaml/getYamlFromJson'
import { getYamlText } from '@/core/data-formats/yaml/getYamlText'
import { getFrozen, parseJsonOptions, parseNumber, parseShape, parseYamlOptions } from './parsing'
import { attempt, getError, getState, getValue } from './world'

Given('the options', (table: DataTable) => {
  getState().options = table.raw() as [string, string][]
})

When(/^I parse the yaml (.+)$/, (yaml: string) => {
  attempt(() => getParsedYaml(yaml))
})

When('I parse the yaml:', (yaml: string) => {
  attempt(() => getParsedYaml(yaml))
})

When('I read {string} from the yaml:', (description: string, yaml: string) => {
  attempt(() => getParsedYaml(yaml, parseShape(description)))
})

When('I write the frozen json as yaml:', (json: string) => {
  attempt(() => getYamlText(getFrozen(JSON.parse(json) as JsonValue), parseYamlOptions(getState().options)))
})

When(/^I write the json (.+) as yaml$/, (json: string) => {
  attempt(() => getYamlText(JSON.parse(json) as JsonValue, parseYamlOptions(getState().options)))
})

When('I write the json as yaml:', (json: string) => {
  attempt(() => getYamlText(JSON.parse(json) as JsonValue, parseYamlOptions(getState().options)))
})

When('I convert the yaml to json:', (yaml: string) => {
  attempt(() => getJsonFromYaml(yaml, parseJsonOptions(getState().options)))
})

When('I convert the json to yaml:', (json: string) => {
  attempt(() => getYamlFromJson(json, parseYamlOptions(getState().options)))
})

Then(/^the parsed value should be the json (.+)$/, (json: string) => {
  assert.strictEqual(JSON.stringify(getValue()), JSON.stringify(JSON.parse(json)))
})

Then('the parsed value should be:', (json: string) => {
  assert.strictEqual(JSON.stringify(getValue()), JSON.stringify(JSON.parse(json)))
})

Then(/^the parsed value should be the number (.+)$/, (word: string) => {
  assert.ok(Object.is(getValue(), parseNumber(word)), `expected ${word}, got ${String(getValue())}`)
})

// Written YAML ends with a line break, which a scenario's text leaves out.
Then(/^the yaml should be (.+)$/, (yaml: string) => {
  assert.strictEqual(getValue(), `${yaml}\n`)
})

Then('the yaml should be:', (yaml: string) => {
  assert.strictEqual(getValue(), `${yaml}\n`)
})

Then('the json should be:', (json: string) => {
  assert.strictEqual(getValue(), json)
})

// A regular expression, because messages can quote names ("unidentified alias "x"").
Then(/^it should fail with "(.*)"$/, (message: string) => {
  assert.strictEqual(getError().message, message)
})

Then('it should fail', () => {
  getError()
})
