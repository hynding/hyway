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

        Scenario Outline: more ways to write nodes
            When I parse the yaml:
                """
                <yaml>
                """
            Then the parsed value should be the json <json>

            Examples:
                | yaml                                   | json                  |
                | \| \n a                                | "a\\n"                |
                | -\n- a                                 | [null,"a"]            |
                | - a\n - b                              | ["a - b"]             |
                | key: a\n  b                            | {"key":"a b"}         |
                | 'a\n b'                                | "a b"                 |
                | "a\\\n  b"                             | "ab"                  |
                | [a: 1, ? b]                            | [{"a":1},{"b":null}]  |
                | !<tag:yaml.org,2002:str> 1             | "1"                   |
                | %YAML 1.2 # c\n--- a                   | "a"                   |
                | %TAG ! tag:yaml.org,2002:\n--- !str 1  | "1"                   |
                | &k a: 1\nb: *k                         | {"a":1,"b":"a"}       |
                | &a a: 1\n&a b: 2\nc: *a                | {"a":1,"b":2,"c":"b"} |
                | ! [a]                                  | ["a"]                 |

        Scenario Outline: double-quoted escapes
            When I parse the yaml <yaml>
            Then the parsed value should be the json <json>

            Examples:
                | yaml                                           | json                                                                         |
                | "\\0\\a\\b\\t\\n\\v\\f\\r\\e\\ \\"\\/\\\\"     | "\\u0000\\u0007\\b\\t\\n\\u000b\\f\\r\\u001b \\"/\\\\"                       |
                | "\\N\\_\\L\\P"                                 | "\\u0085\\u00a0\\u2028\\u2029"                                               |
                | "\\x41\\u00e9\\U0001F600 \\ud83d\\ude00"       | "Aé😀 😀"                                                                    |

        Scenario: the whole document may be indented
            When I parse the yaml:
                """
                  a: 1
                  b: 2
                """
            Then the parsed value should be the json {"a":1,"b":2}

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
                | "\\xZZ"       | expected hexadecimal character (1:4)                     |
                # js-yaml turns this escape into two lone surrogates, which a Rust string cannot hold.
                | "\\U00110000" | escaped character is out of the Unicode range (1:11)     |

        Scenario Outline: errors in nodes, tags and directives
            When I parse the yaml:
                """
                <yaml>
                """
            Then it should fail with "<message>"

            Examples: nodes
                | yaml                  | message                                                                                       |
                | a\n b: c              | end of the stream or a document separator is expected (2:3)                                   |
                | a: &x 1\nb: !!str *x  | alias node should not have any properties (2:10)                                              |
                | a: 1\n"b\n c": 2      | can not read a block mapping entry; a multiline key may not be an implicit key (3:4)          |
                | a: 1\n"b":c           | a whitespace character is expected after the key-value separator within a block mapping (2:5) |
                | \|0\n a               | bad explicit indentation width of a block scalar; it cannot be less than one (1:2)            |
                | \|12\n a              | repeat of an indentation width identifier (1:3)                                               |
                | "a\n---\n"            | unexpected end of the document within a double quoted scalar (2:1)                            |
                | 'a\n---\n'            | unexpected end of the document within a single quoted scalar (2:1)                            |
                | - [a]\n  b            | bad indentation of a sequence entry (2:3)                                                     |
                | a: & x                | name of an anchor node must contain at least one character (1:5)                              |
                | *                     | name of an alias node must contain at least one character (1:2)                               |

            Examples: tags
                | yaml          | message                                             |
                | !!map [a]     | unknown sequence tag !<tag:yaml.org,2002:map> (1:1) |
                | a: !!str\n- b | unknown sequence tag !<tag:yaml.org,2002:str> (1:4) |
                | !<x           | unexpected end of the stream within a verbatim tag (1:4) |
                | !a!b!c x      | tag suffix cannot contain exclamation marks (1:5)   |
                | !a$!x a       | named tag handle cannot contain such characters (1:4) |
                | !a,b x        | tag suffix cannot contain flow indicator characters (1:5) |
                | !a^ x         | tag name cannot contain such characters: a^ (1:4)   |
                | !a%ff x       | tag name is malformed: a%ff (1:6)                   |

            Examples: directives
                | yaml                        | message                                                                |
                | %YAML 1.2\na: 1             | directives end mark is expected (2:1)                                  |
                | %YAML 2.0\n--- a            | unacceptable YAML version of the document (2:1)                        |
                | %TAG !\n--- a               | TAG directive accepts exactly two arguments (2:1)                      |
                | %TAG x y\n--- a             | ill-formed tag handle (first argument) of the TAG directive (2:1)      |
                | %TAG ! a:\n%TAG ! b:\n--- a | there is a previously declared suffix for "!" tag handle (3:1)         |
                | %TAG ! ,x\n--- a            | ill-formed tag prefix (second argument) of the TAG directive (2:1)     |
                | %TAG ! %ff\n--- a           | tag prefix is malformed: %ff (2:1)                                     |

        Scenario: nesting is limited to 100 collections
            When I parse the yaml:
                """
                [[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[[]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]]
                """
            Then it should fail with "nesting exceeded maxDepth (100) (1:100)"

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

            # YAML 1.1 readers still load these as numbers, booleans, null or timestamps.
            Examples: strings that read as other types in YAML 1.1 or 1.2
                | json                           | yaml                           |
                | "0b101"                        | '0b101'                        |
                | "0x1F_FF"                      | '0x1F_FF'                      |
                | "0x1f"                         | '0x1f'                         |
                | "0o17"                         | '0o17'                         |
                | "017"                          | '017'                          |
                | "08"                           | '08'                           |
                | "0_7"                          | '0_7'                          |
                | "+1_000"                       | '+1_000'                       |
                | "1:30"                         | '1:30'                         |
                | "-1:30:15"                     | '-1:30:15'                     |
                | "1:"                           | '1:'                           |
                | "0"                            | '0'                            |
                | "1.5e+3"                       | '1.5e+3'                       |
                | "1.5e3"                        | '1.5e3'                        |
                | ".5"                           | '.5'                           |
                | "+.5E-3"                       | '+.5E-3'                       |
                | "1:30.5"                       | '1:30.5'                       |
                | "1."                           | '1.'                           |
                | "1e5"                          | '1e5'                          |
                | "1E-5"                         | '1E-5'                         |
                | ".inf"                         | '.inf'                         |
                | "-.Inf"                        | '-.Inf'                        |
                | ".NaN"                         | '.NaN'                         |
                | "._"                           | '._'                           |
                | "."                            | '.'                            |
                | "-"                            | '-'                            |
                | "20011214"                     | '20011214'                     |
                | "2001-12-14t21:59:43.10-05:00" | '2001-12-14t21:59:43.10-05:00' |
                | "2001-12-14 21:59:43.10 Z"     | '2001-12-14 21:59:43.10 Z'     |
                | "2001-1-2 3:04:05"             | '2001-1-2 3:04:05'             |
                | "2001-12-14T21:59:43"          | '2001-12-14T21:59:43'          |
                | "2001-12-14 21:59:43 +5"       | '2001-12-14 21:59:43 +5'       |
                | "2001-12-14 21:59:43-05:30"    | '2001-12-14 21:59:43-05:30'    |
                | "y"                            | 'y'                            |
                | "NO"                           | 'NO'                           |
                | "Off"                          | 'Off'                          |
                | "on"                           | 'on'                           |
                | "Null"                         | 'Null'                         |

            Examples: strings that only look like other types
                | json                      | yaml                    |
                | "0b"                      | 0b                      |
                | "0b12"                    | 0b12                    |
                | "0x"                      | 0x                      |
                | "1.5x"                    | 1.5x                    |
                | "1e"                      | 1e                      |
                | "1e+"                     | 1e+                     |
                | "1-2"                     | 1-2                     |
                | "+"                       | +                       |
                | "2001-12-1"               | 2001-12-1               |
                | "2001-12-14 21:59"        | 2001-12-14 21:59        |
                | "2001-12-14 21:59:43.1 x" | 2001-12-14 21:59:43.1 x |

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

        Scenario Outline: folding, escapes and indentation indicators
            Given the options
                | line width | <width> |
            When I write the json <json> as yaml
            Then the yaml should be:
                """
                <yaml>
                """

            Examples:
                | json                                                                                                     | width | yaml                                                                                                                                 |
                | {"a":"word word word word word word word word word word word word word word word word word word word word\\nnext line\\n\\nlast"} | 40    | a: >-\n  word word word word word word word word\n  word word word word word word word word\n  word word word word\n\n  next line\n\n\n  last |
                | ["x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x\\n  more"]                                 | 40    | - >-\n  x x x x x x x x x x x x x x x x x x x x\n  x x x x x x x x x x x\n    more                                                  |
                | {"a":"\\u0001\\u0080\\ufffe x"}                                                                         | 80    | a: "\\x01\\x80\\uFFFE x"                                                                                                             |
                | {"a":" lead\\nnext"}                                                                                     | 80    | a: \|2-\n   lead\n  next                                                                                                             |
                | "\\u0000\\u0007\\b\\t\\n\\u000b\\f\\r\\u001b\\"\\\\\\u0085\\u00a0\\u2028\\u2029"                        | 80    | "\\0\\a\\b\\t\\n\\v\\f\\r\\e\\"\\\\\\N\\_\\L\\P"                                                                                     |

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
