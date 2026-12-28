@typescript
Feature: Tables, a layout's number types and changes in place in a hyway file

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Kitchen

            ## options (*)

                burners: { type: count, default: 4 }

            ## tool (|)

                pan: For frying.
                pot: For boiling.

            ## course (@)

                number: count
                tool
                minutes: integer

            ## kitchen state ($)

                options
                heat: integer
                table: rect
                courses: list of course
                served: count

            ## new kitchen (+)

                Where _options_
                Then set table to a rect with x -> 0, y -> 0, width -> 4, height -> 2

            ## Steps

                Given _number_ more served
                    add number to served

            ## Layout

                rust:
                    types:
                        count: i32
                        integer: i32

            ## Engine

                shows:
                    table
                does:
                    restart: new kitchen
            """

    Rule: A constant can be a table of a shape's values

        Background:
            Given the hyway topic:
                """
                # Kitchen menu

                ## menu = list of *course*

                Every course there is.

                    | number | tool | minutes |
                    | 1      | pan  | 10      |
                    | 2      | pot  | -5      |

                ## courses with (%)

                    Where _tool_
                    Providing list of *course*
                    Then give those _course_ in menu where tool of course is tool
                """

        Scenario Outline: The table and what reads it in <language>
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                    |
                | typescript | const MENU: readonly Course[] = [                       |
                | typescript | { number: 1, tool: "pan", minutes: 10 },                |
                | typescript | { number: 2, tool: "pot", minutes: -5 },                |
                | typescript | return MENU.filter((course) => course.tool === tool);   |
                | rust       | const MENU: [Course; 2] = [                             |
                | rust       | Course { number: 1, tool: Tool::Pan, minutes: 10 },     |
                | rust       | Course { number: 2, tool: Tool::Pot, minutes: -5 },     |
                | rust       | MENU.iter().copied().filter(\|&course\| course.tool == tool).collect() |

    Rule: Every row of a table has a cell for each field of the header

        Background:
            Given the hyway topic:
                """
                # Kitchen menu

                ## menu = list of *course*

                    | number | tool | minutes |
                    | 1      | pan  |
                """

        Scenario Outline: A row with a cell too few in <language>
            Then writing the hyway file in <language> should fail with "hyway cannot write the row \"1 | pan\" of \"menu\": it needs 3 cells"

            Examples:
                | language   |
                | typescript |
                | rust       |

    Rule: A layout keeps the game's own numbers in the types it names

        Background:
            Given the hyway topic:
                """
                # Kitchen heat

                ## warm up (#)

                    Then set heat to heat + 1
                    set heat to 10 - heat
                    set heat to heat * 2

                ## doubled minutes (~%)

                    Where _course_
                    Providing *integer*
                    Then give minutes of course * 2

                ## all minutes (%)

                    Providing list of *integer*
                    Then give each _course_ in courses as doubled minutes of course

                ## row size (~%)

                    Where _row_ is list of *integer*
                    Providing *count*
                    Then give length of row

                ## row sizes (%)

                    Where _rows_ is list of list of *integer*
                    Providing list of *count*
                    Then give each _row_ in rows as row size of row

                ## heat for (%)

                    Where _passed_ is *count*
                    Providing *integer*
                    Then give ramped number of 1, 9, 2, passed
                """

        Scenario Outline: <item> in rust: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item            | case                                             | text                                                              |
                | warm up         | a number set to itself and more                  | self.heat += 1;                                                   |
                | warm up         | one set to another number less itself            | self.heat = 10 - self.heat;                                       |
                | warm up         | one set to itself times another                  | self.heat *= 2;                                                   |
                | doubled minutes | what it provides is in the layout's type         | fn doubled_minutes(course: Course) -> i32 {                       |
                | all minutes     | a function that is only handed the item is named | self.courses.iter().copied().map(Self::doubled_minutes).collect() |
                | row sizes       | a function handed a list as a slice is called    | rows.iter().map(\|row\| Self::row_size(row)).collect()            |
                | heat for        | an input is in the layout's type                 | pub fn heat_for(passed: i32) -> i32 {                             |

        Scenario: typescript has one type for every number
            When I write the hyway item "warm up" in typescript
            Then the written text should hold:
                """
                kitchen = { ...kitchen, heat: kitchen.heat + 1 };
                """

    Rule: Engines and steps read what the layout says

        Scenario: a shape of more than two numbers names how many it takes
            When I write the game's engine in rust
            Then the written text should hold:
                """
                /** Numbers a rect takes. */
                const RECT_SIZE = 4;

                /** The rects a flat `[x, y, width, height, ...]` array holds. */
                const getRectList = (flat: Int32Array): Rect[] =>
                Array.from({ length: flat.length / RECT_SIZE }, (_, index) => {
                const [x, y, width, height] = getRequiredItems(flat, index * RECT_SIZE, RECT_SIZE);
                return { x, y, width, height };
                });
                """

        Scenario Outline: a step adds to the game in <language>
            When I write the game's steps in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                                |
                | typescript | this.state = { ...this.game, served: this.game.served + number };   |
                | rust       | game.served += number;                                              |
