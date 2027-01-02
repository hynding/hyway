@typescript @rust
Feature: Constants that hold a shape in a hyway file

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Pond

            ## pond radius = 500.0

            ## lily count = 12

            ## middle = a vector with x -> pond radius, y -> pond radius / 2

            The middle of the pond.

            ## colour (|)

                white: Plain.
                pink: Rare.

            ## lily (@)

                at: vector
                colour
                petals: count
                open: yes or no
                neighbour: grid point or nothing

            ## first lily = a lily with at -> middle, colour -> pink, petals -> lily count - 2, open -> yes, neighbour -> nothing

            ## options (*)

                lilies: { type: count, default: 3 }

            ## pond state ($)

                options
                frog: vector
            """

    Rule: A constant's heading makes the shape it holds

        Background:
            Given the hyway topic:
                """
                # Pond frog

                ## start = a vector with x -> x of middle, y -> -1

                ## new pond (+)

                    Where _options_
                    Then set frog to middle

                ## reach (%)

                    Providing *number*
                    Then give vector length of (vector difference of frog, middle)

                ## height (%)

                    Providing *number*
                    Then give y of middle - y of start

                ## home (?)

                    Then give x of frog is about x of middle
                """

        Scenario Outline: <part> in <language>
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | part                       | language   | text                                                                                                                                    |
                | a shape                    | typescript | export const MIDDLE: Vector = { x: POND_RADIUS, y: POND_RADIUS / 2 };                                                                   |
                | a shape                    | rust       | pub const MIDDLE: Vector = Vector { x: POND_RADIUS, y: POND_RADIUS / 2.0 };                                                             |
                | its description            | typescript | /** The middle of the pond. */                                                                                                          |
                | its description            | rust       | /// The middle of the pond.                                                                                                             |
                | a shape of the game's own  | typescript | export const FIRST_LILY: Lily = { at: MIDDLE, colour: "pink", petals: LILY_COUNT - 2, open: true, neighbour: null };                     |
                | a shape of the game's own  | rust       | pub const FIRST_LILY: Lily = Lily { at: MIDDLE, colour: Colour::Pink, petals: LILY_COUNT - 2, open: true, neighbour: None };             |
                | a topic's own              | typescript | const START: Vector = { x: MIDDLE.x, y: -1 };                                                                                           |
                | a topic's own              | rust       | const START: Vector = Vector { x: MIDDLE.x, y: -1.0 };                                                                                  |
                | a field set to it          | typescript | frog: MIDDLE                                                                                                                            |
                | a field set to it          | rust       | Self { options, frog: MIDDLE }                                                                                                          |
                | an input it is handed as   | typescript | getVectorLength(getVectorDifference(state.frog, MIDDLE))                                                                                |
                | an input it is handed as   | rust       | vector_length(vector_difference(self.frog, MIDDLE))                                                                                     |
                | its fields                 | typescript | return MIDDLE.y - START.y;                                                                                                              |
                | its fields                 | rust       | MIDDLE.y - START.y                                                                                                                      |
                | a comparison with its part | rust       | (self.frog.x - MIDDLE.x).abs() < 0.001                                                                                                  |

    Rule: A constant is known before a game runs

        Scenario Outline: <case>
            Given the hyway topic:
                """
                # Pond frog

                ## twice (%)

                    Where _size_ is *number*
                    Providing *number*
                    Then give size * 2

                ## start = a vector with x -> <value>, y -> 0

                ## far = 9.5
                """
            Then writing the hyway file in <language> should fail with '<message>'

            Examples:
                | case                             | value                   | language   | message                                                                                                   |
                | a constant that comes after it   | far                     | typescript | hyway cannot find a constant called "far" above "start"                                                   |
                | the constant itself              | x of start              | typescript | hyway cannot find a constant called "start" above "start"                                                 |
                | a name nothing has               | fare                    | typescript | hyway cannot find a constant called "fare" above "start"                                                  |
                | a field of the state             | x of frog               | typescript | hyway cannot find a constant called "frog" above "start"                                                  |
                | a function                       | (twice of pond radius)  | typescript | hyway cannot write "start": a constant holds numbers, words, shapes and other constants                   |
                | one of two values                | (1 when yes, otherwise 2) | typescript | hyway cannot write "start": a constant holds numbers, words, shapes and other constants                 |
                | a whole number as another type   | lily count              | rust       | hyway cannot write "start" in rust: a constant cannot turn a whole number into another type               |

    Rule: A table's cells may name constants too

        Scenario Outline: A cell in <language>
            Given the hyway topic:
                """
                # Pond frog

                ## stops = list of *vector*

                    | x           | y             |
                    | pond radius | pond radius * 2 |
                    | x of middle | 0             |
                """
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                 |
                | typescript | { x: POND_RADIUS, y: POND_RADIUS * 2 },              |
                | typescript | { x: MIDDLE.x, y: 0 },                               |
                | rust       | Vector { x: POND_RADIUS, y: POND_RADIUS * 2.0 },     |
                | rust       | Vector { x: MIDDLE.x, y: 0.0 },                      |
