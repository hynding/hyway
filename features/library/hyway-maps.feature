@typescript
Feature: Language maps

    A language's map, `languages/hyway/maps/<language>.yaml`, says how written-out code names
    things, what hyway's built-in types and values are called, and how its simplest operations
    are written. The writers and the check of the wrappings read it, so none of it is said twice.

    Background:
        Given the hyway game:
            """
            # Lamp

            A lamp that burns out.

            ## max glow = 9

            ## options (*)

                level: { type: count, default: 2 }
                bright: { type: yes or no, default: yes }

            ## lamp state ($)

                options
                glow: count
                sparks: list of count
                last spark: count or nothing
            """
        And the hyway topic:
            """
            # Lamp burning

            How a lamp burns.

            ## half glow (%)

            Half of what glows, up to the most a lamp can.

                Providing *count*
                Then give smaller of max glow and glow divided down by 2

            ## spark count (%)

            How many sparks there are.

                Providing *count*
                Then give length of sparks

            ## dark (?)

            Whether nothing glows.

                Then give last spark is nothing and sparks is empty

            ## move (#)

            Puts the lamp out.

                Then set last spark to nothing
            """

    @rust
    Rule: Written-out code says what the map says

        Scenario Outline: <case> in <language>
            Given the <language> map with "<entry>" as "<changed>"
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <written>
                """

            Examples:
                | case                 | language   | entry                                | changed                                | written                               |
                | A number type        | typescript | count: number                        | count: bigint                          | glow: bigint;                         |
                | A number type        | rust       | count: usize                         | count: u32                             | pub glow: u32,                        |
                | A list               | typescript | "{item}[]"                           | "Array<{item}>"                        | sparks: Array<number>;                |
                | A list               | rust       | "Vec<{item}>"                        | "Box<[{item}]>"                        | pub sparks: Box<[usize]>,             |
                | A value or nothing   | typescript | "{type} \| null"                     | "{type} \| undefined"                  | lastSpark: number \| undefined;       |
                | A function's name    | typescript | function: get + PascalCase           | function: camelCase                    | export function halfGlow(             |
                | A question's name    | rust       | predicate: is_ + snake_case          | predicate: has_ + snake_case           | pub fn has_dark(                      |
                | A type's name        | rust       | type: PascalCase                     | type: Hyway + PascalCase               | pub struct HywayLampState {           |
                | A constant's name    | typescript | constant: UPPER_SNAKE_CASE           | constant: K_ + PascalCase              | const K_MaxGlow = 9;                  |
                | A default            | rust       | "yes": "true"                        | "yes": "YES"                           | bright: YES,                          |
                | Nothing              | typescript | nothing: "null"                      | nothing: "undefined"                   | lastSpark: undefined                  |
                | The smaller of two   | typescript | "Math.min({a}, {b})"                 | "least({a}, {b})"                      | least(MAX_GLOW, Math.floor(           |
                | The smaller of two   | rust       | "{a}.min({b})"                       | "{a}.least({b})"                       | MAX_GLOW.least(self.glow / 2)         |
                | A division           | typescript | "Math.floor({a} / {b})"              | "divided({a}, {b})"                    | divided(state.glow, 2)                |
                | A check for nothing  | rust       | "{value}.is_none()"                  | "{value} == None"                      | self.last_spark == None               |
                | A check for no items | typescript | "{list}.length === 0"                | "isEmpty({list})"                      | isEmpty(state.sparks)                 |
                | A word the map keeps | rust       | move: apply_move                     | move: go                               | pub fn go(&mut self)                  |

        Scenario: A list's length is turned into the number type the map gives
            Given the rust map with "count: usize" as "count: u32"
            When I write the hyway file in rust
            Then the written text should hold:
                """
                u32::try_from(self.sparks.len()).expect("the number fits in a u32")
                """

        Scenario: A layout's own name wins over a word the map keeps
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    level: { type: count, default: 2 }

                ## lamp state ($)

                    options
                    last spark: count or nothing

                ## Layout

                    rust:
                        names:
                            move: put_out
                """
            When I write the hyway item "move" in rust
            Then the written text should hold:
                """
                pub fn put_out(&mut self)
                """

    Rule: Wrappings are checked with the same map

        Scenario: A type the map calls something else is a difference
            Given the rust map with "count: usize" as "count: u32"
            And the hyway wrapping:
                """
                # item count (%)

                    Providing *count*

                    Wraps
                        In rust, item_count from hyway_core::arrays
                """
            And the rust export "item_count" is:
                """
                pub fn item_count() -> usize {
                """
            When I check the hyway wrapping
            Then the wrapping's problems should be
                """
                rust: item_count gives usize, not u32
                """

        Scenario: A project without a language's map cannot be checked
            Given the project's file "hyway.yaml" is
                """
                hyway: 1
                """
            And the project's file "languages/hyway/item-count.hyway" is
                """
                # item count (%)
                """
            When I run the hyway command "check"
            Then the hyway command should say
                """
                languages/hyway: no languages/hyway/maps/typescript.yaml
                """
            And the hyway command should have failed

    @rust
    Rule: A map says everything hyway reads and nothing else

        Scenario Outline: A map with <case>
            Given the rust map with "<entry>" as "<changed>"
            Then writing the hyway file in rust should fail with "<message>"

            Examples:
                | case                             | entry                      | changed              | message                                                             |
                | an entry left out                | count: usize               | # none               | the rust map does not say types: count                              |
                | an entry hyway does not know     | count: usize               | counts: usize        | the rust map says types: counts, which hyway does not read          |
                | an entry that is not text        | count: usize               | count: [usize]       | the rust map does not say types: count                              |
                | a section hyway does not know    | reserved:                  | kept:                | the rust map says kept, which hyway does not read                   |
                | a section that is not a map      | types:                     | types: all\nkinds:   | the rust map says kinds, which hyway does not read                  |
                | a casing hyway does not know     | type: PascalCase           | type: Pascal         | the rust map cannot name a type by Pascal                           |
                | an operation short of a value    | "{a}.min({b})"             | "{a}.min()"          | the rust map writes smaller of {a} and {b} without {b}              |
                | an operation with a value of its own | "{a}.min({b})"         | "{a}.min({b}, {c})"  | the rust map writes smaller of {a} and {b} with an unknown {c}      |
