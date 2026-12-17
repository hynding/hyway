/** Maps the canonical rule names in scenarios to the rule ids in tools/lint/plugin.mjs. */

const RULE_IDS = {
  "no boolean parameters": "no-boolean-parameters",
  "file name matches export": "file-name-matches-export",
  "one export per file": "one-export-per-file",
};

export function parseRuleId(name) {
  const id = RULE_IDS[name];
  if (id === undefined) throw new RangeError(`unknown lint rule "${name}"`);
  return id;
}
