@typescript @rust
Feature: Data formats
    YAML and JSON conversion that behaves like the js-yaml package: `load` reads one document
    with the YAML 1.2 core schema and `dump` writes block-style YAML. Every expected value here
    is what js-yaml 5 gives for the same input.

    Rule: Reading YAML gives JSON values

        Scenario Outline: plain scalars resolve with the core schema
            When I parse the yaml <yaml>
            Then the parsed value should be the json <json>

            Examples:
                | yaml                 | json                 |
                | ~                    | null                 |
                | null                 | null                 |
                | Null                 | null                 |
                | true                 | true                 |
                | False                | false                |
                | yes                  | "yes"                |
                | 0x1F                 | 31                   |
                | 0o17                 | 15                   |
                | 017                  | 17                   |
                | -12                  | -12                  |
                | +12                  | 12                   |
                | 1.5e3                | 1500                 |
                | .5                   | 0.5                  |
                | 5.                   | 5                    |
                | -0                   | 0                    |
                | 12345678901234567890 | 12345678901234567000 |
                | 1e400                | "1e400"              |
                | 0b101                | "0b101"              |
                | 2001-12-14           | "2001-12-14"         |
                | 12:30                | "12:30"              |
                | "quoted 1"           | "quoted 1"           |
                | 'it''s'              | "it's"               |

        Scenario Outline: special floats
            When I parse the yaml <yaml>
            Then the parsed value should be the number <number>

            Examples:
                | yaml  | number    |
                | .inf  | infinity  |
                | -.Inf | -infinity |
                | .NaN  | nan       |

        Scenario: block collections, flow collections and comments
            When I parse the yaml:
                """
                # a service definition
                name: web
                ports: [80, 443]
                env: {DEBUG: false, LEVEL: 2}
                volumes:
                  - ./data:/data
                  - type: tmpfs
                    target: /tmp # in memory
                empty:
                """
            Then the parsed value should be:
                """
                {"name":"web","ports":[80,443],"env":{"DEBUG":false,"LEVEL":2},"volumes":["./data:/data",{"type":"tmpfs","target":"/tmp"}],"empty":null}
                """

        Scenario: block scalars keep or fold their lines
            When I parse the yaml:
                """
                literal: |
                  one
                  two
                folded: >-
                  one
                  two

                  three
                kept: |+
                  end

                stripped: |-
                  end
                """
            Then the parsed value should be:
                """
                {"literal":"one\ntwo\n","folded":"one two\nthree","kept":"end\n\n","stripped":"end"}
                """

        Scenario: quoted scalars decode escapes and fold lines
            When I parse the yaml:
                """
                double: "tab\tsmile \U0000263A \x41"
                single: 'no \t escape'
                folded: "one
                  two"
                """
            Then the parsed value should be:
                """
                {"double":"tab\tsmile ☺ A","single":"no \\t escape","folded":"one two"}
                """

        Scenario: aliases repeat anchored values
            When I parse the yaml:
                """
                base: &base
                  image: node
                  tags: [a, b]
                copy: *base
                """
            Then the parsed value should be:
                """
                {"base":{"image":"node","tags":["a","b"]},"copy":{"image":"node","tags":["a","b"]}}
                """

        Scenario: keys become strings in JavaScript object order
            When I parse the yaml:
                """
                b: 1
                2: x
                1: y
                true: t
                null: n
                """
            Then the parsed value should be:
                """
                {"1":"y","2":"x","b":1,"true":"t","null":"n"}
                """

        Scenario: explicit tags choose the type
            When I parse the yaml:
                """
                - !!str 12
                - !!int "3"
                - !!float 1
                - !!null ""
                - ! 12
                """
            Then the parsed value should be:
                """
                ["12",3,1,null,"12"]
                """

        Scenario: a document may start with a marker and end with one
            When I parse the yaml:
                """
                %YAML 1.2
                --- |
                  text
                ...
                """
            Then the parsed value should be:
                """
                "text\n"
                """

    Rule: Invalid YAML fails with a message and a 1-based line and column

        Scenario Outline: one-line errors
            When I parse the yaml <yaml>
            Then it should fail with "<message>"

            Examples:
                | yaml     | message                                                       |
                | a: *x    | unidentified alias "x" (1:5)                                  |
                | a: [1, 2 | unexpected end of the stream within a flow collection (1:9)   |
                | a: b: c  | bad indentation of a mapping entry (1:5)                      |
                | !foo x   | unknown scalar tag !<!foo> (1:1)                              |
                | "\\q"    | unknown escape sequence (1:3)                                 |

        Scenario: an empty stream has no document
            When I parse the yaml:
                """
                # only a comment
                """
            Then it should fail with "expected a document, but the input is empty (1:1)"

        Scenario: a stream with two documents
            When I parse the yaml:
                """
                --- 1
                --- 2
                """
            Then it should fail with "expected a single document in the stream, but found more (2:1)"

        Scenario: duplicated keys
            When I parse the yaml:
                """
                a: 1
                a: 2
                """
            Then it should fail with "duplicated mapping key (2:1)"

        Scenario: tabs in indentation
            When I parse the yaml:
                """
                a:
                	- 1
                """
            Then it should fail with "tab characters must not be used in indentation (2:1)"

        Scenario: collections cannot be keys
            When I parse the yaml:
                """
                ? [a]
                : b
                """
            Then it should fail with "object-based map does not support complex keys (1:1)"

        Scenario: flow collections must stay indented
            When I parse the yaml:
                """
                a:
                  b: [1,
                  2]
                """
            Then it should fail with "deficient indentation (3:3)"

        # Not in js-yaml, which shares aliased values instead of copying them. Copies stop at one
        # million values and string characters, so nested aliases cannot exhaust memory.
        Scenario: aliases cannot expand without limit
            When I parse the yaml:
                """
                a: &a [lol, lol, lol, lol, lol, lol, lol, lol, lol, lol]
                b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]
                c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]
                d: &d [*c, *c, *c, *c, *c, *c, *c, *c, *c, *c]
                e: &e [*d, *d, *d, *d, *d, *d, *d, *d, *d, *d]
                f: [*e, *e, *e, *e, *e, *e, *e, *e, *e, *e]
                """
            Then it should fail with "aliases expand beyond 1000000 values and characters (6:10)"

        Scenario: aliases within the limit are copied
            When I parse the yaml:
                """
                base: &base {name: web, ports: [80, 443]}
                copies: [*base, *base]
                """
            Then the parsed value should be:
                """
                {"base":{"name":"web","ports":[80,443]},"copies":[{"name":"web","ports":[80,443]},{"name":"web","ports":[80,443]}]}
                """

    Rule: Writing YAML quotes only what would read back differently

        Scenario Outline: strings
            When I write the json <json> as yaml
            Then the yaml should be <yaml>

            Examples:
                | json             | yaml         |
                | "hello"          | hello        |
                | ""               | ''           |
                | "yes"            | 'yes'        |
                | "1.5"            | '1.5'        |
                | "~"              | '~'          |
                | "2001-12-14"     | '2001-12-14' |
                | "<<"             | '<<'         |
                | "a: b"           | 'a: b'       |
                | "- a"            | '- a'        |
                | "#a"             | '#a'         |
                | "a#b"            | a#b          |
                | "-a"             | -a           |
                | "it's"           | it's         |
                | "say \\"hi\\""   | say "hi"     |
                | " "              | " "          |
                | "tab\\there"     | "tab\\there" |
                | "é ☺"            | é ☺          |

        Scenario Outline: numbers, booleans and null
            When I write the json <json> as yaml
            Then the yaml should be <yaml>

            Examples:
                | json  | yaml   |
                | 123   | 123    |
                | 1.5   | 1.5    |
                | 0.1   | 0.1    |
                | -0    | -0.0   |
                | 1e21  | 1.e+21 |
                | 1e-7  | 1.e-7  |
                | true  | true   |
                | null  | null   |

        Scenario: nested collections
            When I write the json as yaml:
                """
                {"name":"web","ports":[80,443],"env":{},"tags":[],"volumes":[{"type":"tmpfs","target":"/tmp"},[1,2]]}
                """
            Then the yaml should be:
                """
                name: web
                ports:
                  - 80
                  - 443
                env: {}
                tags: []
                volumes:
                  - type: tmpfs
                    target: /tmp
                  - - 1
                    - 2
                """

        Scenario: multi-line strings become literal blocks
            When I write the json as yaml:
                """
                {"script":"npm install\nnpm test\n","note":"two\nlines"}
                """
            Then the yaml should be:
                """
                script: |
                  npm install
                  npm test
                note: |-
                  two
                  lines
                """

        Scenario: trailing blank lines are kept and close the document
            When I write the json as yaml:
                """
                {"text":"end\n\n"}
                """
            Then the yaml should be:
                """
                text: |+
                  end

                ...
                """

        Scenario: long strings fold at the line width
            When I write the json as yaml:
                """
                {"description":"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."}
                """
            Then the yaml should be:
                """
                description: >-
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor
                  incididunt ut labore et dolore magna aliqua.
                """

        Scenario: options change indentation, key order and line width
            Given the options
                | indent     | 4    |
                | sort keys  | true |
                | line width | 40   |
            When I write the json as yaml:
                """
                {"b":{"list":[{"x":1}]},"a":"Lorem ipsum dolor sit amet, consectetur adipiscing elit."}
                """
            Then the yaml should be:
                """
                a: >-
                    Lorem ipsum dolor sit amet, consectetur
                    adipiscing elit.
                b:
                    list:
                        -   x: 1
                """

        Scenario: a line width of -1 never folds
            Given the options
                | line width | -1 |
            When I write the json as yaml:
                """
                {"description":"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."}
                """
            Then the yaml should be:
                """
                description: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                """

        Scenario Outline: invalid options
            Given the options
                | <option> | <value> |
            When I write the json 1 as yaml
            Then it should fail with "<message>"

            Examples:
                | option     | value | message                                         |
                | indent     | 0     | indent must be at least 1                       |
                | line width | 0     | line width must be at least 1, or -1 for no limit |

    Rule: Converting between YAML and JSON text

        Scenario: yaml to json is indented by 2 spaces
            When I convert the yaml to json:
                """
                name: web
                ports: [80, 443]
                ratio: .inf
                """
            Then the json should be:
                """
                {
                  "name": "web",
                  "ports": [
                    80,
                    443
                  ],
                  "ratio": null
                }
                """

        Scenario: yaml to json on one line
            Given the options
                | indent | 0 |
            When I convert the yaml to json:
                """
                - a: 1
                - "x\ty"
                """
            Then the json should be:
                """
                [{"a":1},"x\ty"]
                """

        Scenario: json to yaml
            When I convert the json to yaml:
                """
                {"on": true, "list": ["yes", 2, null], "nested": {"a": "multi\nline"}}
                """
            Then the yaml should be:
                """
                'on': true
                list:
                  - 'yes'
                  - 2
                  - null
                nested:
                  a: |-
                    multi
                    line
                """

        Scenario: the json indent must be between 0 and 10
            Given the options
                | indent | 11 |
            When I convert the yaml to json:
                """
                a: 1
                """
            Then it should fail with "indent must be between 0 and 10"

        Scenario: invalid json fails
            When I convert the json to yaml:
                """
                {"a": 1,}
                """
            Then it should fail
