@typescript @rust
Feature: Whole numbers used as numbers with a fraction in a hyway file

    hyway and TypeScript take a whole number wherever a number may have a fraction. Rust keeps the
    two in different types, so the written code turns the whole one into the other.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Greenhouse

            ## full light = 10

            ## options (*)

                warmth: { type: number, default: 1.5 }
                rows: { type: count, default: 3, rust: u32 }
                shift: { type: integer, default: 2, rust: i32 }

            ## bulb (@)

                glow: number

            ## event (!)

                shine:
                    glow: number

            ## greenhouse state ($)

                options
                heat: number
                days: count
                drift: integer
                buds: list of count

            ## new greenhouse (+)

                Where _options_
                Then set heat to rows
                set days to 0
                set drift to 0
                set buds to no counts
            """
        And the hyway topic:
            """
            # Greenhouse growing

            ## share (%)

                Providing *number*
                Then give rows

            ## shifted (%)

                Providing *number*
                Then give -shift

            ## long share (%)

                Providing *number*
                Then give days

            ## deep share (%)

                Providing *number*
                Then give drift

            ## scaled (%)

                Providing *number*
                Then give warmth * rows

            ## scaled first (%)

                Providing *number*
                Then give rows * warmth

            ## dimmed (%)

                Providing *number*
                Then give 0.2 + 0.8 * rows

            ## ratio (%)

                Providing *number*
                Then give rows / shift

            ## half (%)

                Providing *number*
                Then give rows / 2

            ## part of full (%)

                Providing *number*
                Then give warmth * rows / full light

            ## difference (%)

                Providing *number*
                Then give warmth * (rows - 5)

            ## whole difference (%)

                Providing *number*
                Then give rows - 5

            ## pairs (%)

                Providing *number*
                Then give rows divided down by 2

            ## warmer (%)

                Providing *number*
                Then give larger of rows and warmth

            ## chosen (%)

                Providing *number*
                Then give rows when days is 0, otherwise warmth

            ## lit (%)

                Providing *number*
                Then give 1 when days is 0, otherwise warmth

            ## hot (?)

                Then give heat > rows

            ## cool (?)

                Then give rows < heat

            ## warm (?)

                Then give 0 < heat

            ## steady (?)

                Then give heat is about rows

            ## mild (?)

                Then give rows >= 0.5 and rows < heat

            ## bulb lit (%)

                Providing *bulb*
                Then give a bulb with glow -> rows

            ## glows (%)

                Providing list of *number*
                Then give each _bud_ in buds as bud * warmth

            ## shares (%)

                Providing list of *number*
                Then give buds

            ## wide shares (%)

                Providing list of *number*
                Then give those _bud_ in buds where bud > 1

            ## halves (%)

                Providing list of *count*
                Then give each _bud_ in buds as bud / 2

            ## handed (%)

                Providing *number*
                Then give vector length of (a vector with x -> rows, y -> shift)

            ## named (%)

                Providing *number*
                Then let _sum_ be rows + 0.5
                give sum * rows

            ## warm up (#)

                Then add rows to heat

            ## flash (#)

                Then emit shine with glow -> rows

            ## rounded (%)

                Providing *count*
                Then give warmth

            ## halved (%)

                Providing *count*
                Then give rows / 2

            ## fixed (%)

                Providing *count*
                Then give 2.5
            """

    Rule: A whole number gets a fraction where one is wanted or worked with

        Scenario Outline: <case>
            When I write the hyway item "<item>" in rust
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | case                                               | item             | text                                                                                     |
                | a number of 32 bits                                | share            | f64::from(self.options.rows)                                                             |
                | a negated number                                   | shifted          | -f64::from(self.options.shift)                                                           |
                | a number of more bits, by way of 32                | long share       | f64::from(u32::try_from(self.days).expect("the number fits in a u32"))                   |
                | one that may be below zero, by way of 32 bits      | deep share       | f64::from(i32::try_from(self.drift).expect("the number fits in an i32"))                 |
                | the right side of a product                        | scaled           | self.options.warmth * f64::from(self.options.rows)                                       |
                | the left side of a product                         | scaled first     | f64::from(self.options.rows) * self.options.warmth                                       |
                | a side beside digits with a point                  | dimmed           | 0.2 + 0.8 * f64::from(self.options.rows)                                                 |
                | both sides of a division                           | ratio            | f64::from(self.options.rows) / f64::from(self.options.shift)                             |
                | a division by digits                               | half             | f64::from(self.options.rows) / 2.0                                                       |
                | a constant                                         | part of full     | / f64::from(u32::try_from(FULL_LIGHT).expect("the number fits in a u32"))                |
                | a difference in a product, which may be below zero | difference       | self.options.warmth * (f64::from(self.options.rows) - 5.0)                               |
                | a difference by itself, which may be below zero    | whole difference | f64::from(self.options.rows) - 5.0                                                       |
                | what is rounded down, after it is                  | pairs            | f64::from(self.options.rows / 2)                                                         |
                | the greater of two                                 | warmer           | f64::from(self.options.rows).max(self.options.warmth)                                    |
                | one of two                                         | chosen           | if self.days == 0 { f64::from(self.options.rows) } else { self.options.warmth }          |
                | digits as one of two                               | lit              | if self.days == 0 { 1.0 } else { self.options.warmth }                                   |
                | the right side of a comparison                     | hot              | self.heat > f64::from(self.options.rows)                                                 |
                | the left side of a comparison                      | cool             | f64::from(self.options.rows) < self.heat                                                 |
                | digits on the left of a comparison                 | warm             | 0.0 < self.heat                                                                          |
                | what a number is about                             | steady           | (self.heat - f64::from(self.options.rows)).abs() < 0.001                                 |
                | a number inside a range                            | mild             | (0.5..self.heat).contains(&f64::from(self.options.rows))                                 |
                | a field of a new value                             | bulb lit         | Bulb { glow: f64::from(self.options.rows) }                                              |
                | an item of a list                                  | glows            | f64::from(u32::try_from(bud).expect("the number fits in a u32")) * self.options.warmth   |
                | each item of a list, made anew                     | shares           | self.buds.iter().copied().map(\|item\| f64::from(u32::try_from(item).expect("the number fits in a u32"))).collect() |
                | the items of a list a condition holds for          | wide shares      | .map(\|item\| f64::from(u32::try_from(item).expect("the number fits in a u32"))).collect() |
                | a field of a value handed to an export            | handed           | Vector { x: f64::from(self.options.rows), y: f64::from(self.options.shift) }             |
                | a name for a number with a fraction                | named            | sum * f64::from(self.options.rows)                                                       |
                | what is added to a field                           | warm up          | self.heat += f64::from(self.options.rows);                                               |
                | what an event carries                              | flash            | Event::Shine { glow: f64::from(self.options.rows) }                                      |
                | a field of a new state                             | new greenhouse   | heat: f64::from(options.rows)                                                            |

        Scenario: a number that may not fit says that it panics
            When I write the hyway item "long share" in rust
            Then the written text should hold:
                """
                /// # Panics
                """

        Scenario Outline: TypeScript keeps both alike: <item>
            When I write the hyway item "<item>" in typescript
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item       | text                                                                   |
                | share      | return state.options.rows;                                             |
                | ratio      | return state.options.rows / state.options.shift;                       |
                | warmer     | return Math.max(state.options.rows, state.options.warmth);             |
                | difference | return state.options.warmth * (state.options.rows - 5);                |

    Rule: A number with a fraction is not made whole, since nothing says how to round it

        Scenario Outline: <case>
            Then writing the hyway item "<item>" in rust should fail with '<message>'

            Examples:
                | case                      | item    | message                                      |
                | an option                 | rounded | hyway cannot turn f64 into usize in rust yet |
                | a division of whole ones  | halved  | hyway cannot turn f64 into usize in rust yet |
                | the items of a list       | halves  | hyway cannot turn f64 into usize in rust yet |
                | digits with a point       | fixed  | hyway cannot turn f64 into usize in rust yet |
