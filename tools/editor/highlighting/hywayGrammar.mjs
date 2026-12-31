// A TextMate grammar for .hyway files, used by the site, the editor and the VS Code extension. The format
// is described in docs/hyway/grammar.md: Markdown whose blocks indented by four spaces are what the toolchain reads.

const INLINE_PATTERNS = [
  { name: "string.quoted.double.hyway", match: '"[^"]*"' },
  { name: "variable.name.introduced.hyway", match: "(?<!\\w)_[a-z][a-z0-9 ]*_(?!\\w)" },
  { name: "entity.name.type.hyway", match: "(?<!\\*)\\*[a-z][a-z0-9 ]*\\*(?!\\*)" },
  { name: "constant.numeric.hyway", match: "\\b\\d+(\\.\\d+)?\\b" },
  { name: "punctuation.section.group.hyway", match: "[()]" },
  { name: "keyword.operator.hyway", match: "->|[<>]=?|[+*]|(?<= )-(?= )" },
];

const SENTENCE_START = [
  "let",
  "set",
  "do",
  "give",
  "stop",
  "emit",
  "each",
  "when",
  "otherwise when",
  "otherwise",
  "where",
  "expect",
  "refuse with",
  "fill",
  "add",
  "draw",
  "with",
].join("|");

export const hywayGrammar = {
  name: "hyway",
  scopeName: "source.hyway",
  patterns: [
    { include: "#heading" },
    { include: "#scenario" },
    { include: "#block" },
    { include: "#prose" },
  ],
  repository: {
    heading: {
      match: "^(#{1,2} )(.*?)(\\s\\([^)]*\\)|\\s=\\s.*)?$",
      captures: {
        1: { name: "punctuation.definition.heading.hyway" },
        2: { name: "entity.name.function.heading.hyway" },
        3: { name: "keyword.other.kind.hyway" },
      },
    },
    /** Gherkin, for as long as the lines are indented deeper than the word that starts it. */
    scenario: {
      begin: "^ {4}((?:Scenario Outline|Scenario|Background):)(.*)$",
      beginCaptures: {
        1: { name: "keyword.control.gherkin.hyway" },
        2: { name: "entity.name.function.scenario.hyway" },
      },
      while: "^(?= {5,}|\\s*$)",
      patterns: [
        { name: "keyword.control.gherkin.hyway", match: "^\\s*(Given|When|Then|And|But)\\b" },
        { name: "keyword.control.gherkin.hyway", match: "^\\s*Examples:" },
        { name: "punctuation.separator.table.hyway", match: "\\|" },
        { name: "variable.parameter.hyway", match: "<[a-z][^>]*>" },
        { name: "string.quoted.double.hyway", match: '"[^"]*"' },
        { name: "constant.numeric.hyway", match: "(?<![\\w-])-?\\d+(\\.\\d+)?\\b" },
      ],
    },
    block: {
      begin: "^(?= {4})",
      end: "$",
      patterns: [
        {
          name: "keyword.control.gherkin.hyway",
          match:
            "^ {4}(Where|And|Providing|Then|But refuses|Given|When|Wraps|In [a-z]+)(?= |$)|(?<=^ {4}Then )(?:let|set|do|give|stop|emit|each|when|refuse with|draw)\\b",
        },
        {
          match: "^\\s+(about|why):(.*)$",
          captures: { 1: { name: "support.type.property.hyway" } },
        },
        {
          match: "^\\s+([a-z][a-z0-9 ]*)(:)(?= |$)",
          captures: { 1: { name: "support.type.property.hyway" } },
        },
        { name: "keyword.control.hyway", match: `^\\s+(?:${SENTENCE_START})(?= |$)` },
        {
          name: "keyword.control.hyway",
          match:
            "(?<=[ (])(?:each|any|every|those|in|when|unless|while|otherwise|not|and|or|up to|followed by|divided down by|modulo|nothing|turned to|faded to|sliding as|sliding to|sliding|nudging to|falling from|bursting|blowing up|freezing|floating up|rippling|breathing|fading in|after|ms|each event|shown when|popping in|dropping in|fading out|once|shaking when|glowing when|shown as|answered by|kept as|played by|across|down|wide|high|centred|nearest whole of|to \\d+ places?|a cell|standing|scrolling by|each second|over and over|frames|ticks)(?= |$|,|\\))",
        },
        // What a page's look says of its parts, and its colours.
        {
          name: "keyword.control.hyway",
          match:
            "(?<= )(?:at most|tall|round at the top|round|inside|apart|bold|capitals|spaced|lined|ringed|shaded|stretched|under their labels|hovered)(?= |$|,|:)",
        },
        // The shapes of a picture, and what is said of them.
        {
          name: "keyword.control.hyway",
          match: "^\\s+(?:box|circle|oval|line from|path|text|together|frame)(?= |,|$)",
        },
        {
          name: "keyword.control.hyway",
          match:
            "(?<= )(?:thick|around|filled|downwards|sideways|slantwise|outwards|glossy|from|through|striped|every|dashed|by|turned|about|squashed to|times|pierced)(?= |$|,)",
        },
        { name: "constant.other.color.hyway", match: "#(?:[0-9a-f]{6}|[0-9a-f]{3})\\b" },
        // The bars of a constant's table of values.
        { name: "punctuation.separator.table.hyway", match: "\\|" },
        // `yes or no` is a type, so its `or` is not the word that joins two conditions.
        { name: "meta.type.hyway", match: "\\byes or no\\b" },
        ...INLINE_PATTERNS,
      ],
    },
    prose: { name: "string.other.code.hyway", match: "`[^`]+`" },
  },
};
