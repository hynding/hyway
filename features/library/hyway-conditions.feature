@typescript @rust
Feature: Conditions in a hyway file

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Barn

            ## options (*)

                low: { type: count, default: 4 }
                high: { type: count, default: 9 }

            ## weather (|)

                dry: No rain.
                wet: Rain.
                cold: Snow.

            ## barn state ($)

                options
                hens: count
                eggs: integer
                weather
                open: yes or no
                nests: list of count
                yard: list of grid point
                door: grid point
            """

    Scenario Outline: <condition>
        Given the hyway topic:
            """
            # Barn asking

            ## fine (?)

                Then give <condition>

            ## foul (?)

                Then give no when <condition>
                give yes

            ## odd (?)

                Then give no unless <condition>
                give yes
            """
        When I write the hyway item "fine" in typescript
        Then the written text should be:
            """
            export function isFine(state: BarnState): boolean {
              return <typescript>;
            }
            """
        When I write the hyway item "odd" in typescript
        Then the written text should be:
            """
            export function isOdd(state: BarnState): boolean {
              if (<typescript opposite>) return false;
              return true;
            }
            """
        When I write the hyway item "foul" in rust
        Then the written text should be:
            """
                #[must_use]
                pub fn is_foul(&self) -> bool {
                    if <rust> {
                        return false;
                    }
                    true
                }
            """
        When I write the hyway item "odd" in rust
        Then the written text should be:
            """
                #[must_use]
                pub fn is_odd(&self) -> bool {
                    if <rust opposite> {
                        return false;
                    }
                    true
                }
            """

        Examples:
            | condition                                     | typescript                                                                      | typescript opposite                                                             | rust                                                                | rust opposite                                                       |
            | hens < 3                                      | state.hens < 3                                                                  | state.hens >= 3                                                                 | self.hens < 3                                                       | self.hens >= 3                                                      |
            | hens <= 3                                     | state.hens <= 3                                                                 | state.hens > 3                                                                  | self.hens <= 3                                                      | self.hens > 3                                                       |
            | hens > 3                                      | state.hens > 3                                                                  | state.hens <= 3                                                                 | self.hens > 3                                                       | self.hens <= 3                                                      |
            | hens >= 3                                     | state.hens >= 3                                                                 | state.hens < 3                                                                  | self.hens >= 3                                                      | self.hens < 3                                                       |
            | not open                                      | !state.open                                                                     | state.open                                                                      | !self.open                                                          | self.open                                                           |
            | weather is not wet                            | state.weather !== "wet"                                                         | state.weather === "wet"                                                         | self.weather != Weather::Wet                                        | self.weather == Weather::Wet                                        |
            | nests is not empty                            | state.nests.length !== 0                                                        | state.nests.length === 0                                                        | !self.nests.is_empty()                                              | self.nests.is_empty()                                               |
            | not nests has 2                               | !state.nests.includes(2)                                                        | state.nests.includes(2)                                                         | !self.nests.contains(&2)                                            | self.nests.contains(&2)                                             |
            | door is not first of yard                     | !isSameGridPoint(state.door, getRequiredItem(state.yard, 0))                    | isSameGridPoint(state.door, getRequiredItem(state.yard, 0))                     | self.door != self.yard[0]                                           | self.door == self.yard[0]                                           |
            | open and hens > 0                             | state.open && state.hens > 0                                                    | !state.open \|\| state.hens <= 0                                                | self.open && self.hens > 0                                          | !self.open \|\| self.hens <= 0                                      |
            | open and hens > 0 or weather is dry           | (state.open && state.hens > 0) \|\| state.weather === "dry"                     | (!state.open \|\| state.hens <= 0) && state.weather !== "dry"                   | (self.open && self.hens > 0) \|\| self.weather == Weather::Dry      | (!self.open \|\| self.hens <= 0) && self.weather != Weather::Dry    |
            | hens < low or hens > high                     | state.hens < state.options.low \|\| state.hens > state.options.high             | state.hens >= state.options.low && state.hens <= state.options.high             | !(self.options.low..=self.options.high).contains(&self.hens)        | (self.options.low..=self.options.high).contains(&self.hens)         |
            | hens >= low and hens <= high                  | state.hens >= state.options.low && state.hens <= state.options.high             | state.hens < state.options.low \|\| state.hens > state.options.high             | (self.options.low..=self.options.high).contains(&self.hens)         | !(self.options.low..=self.options.high).contains(&self.hens)        |
            | hens >= 1 and hens < high                     | state.hens >= 1 && state.hens < state.options.high                              | state.hens < 1 \|\| state.hens >= state.options.high                            | (1..self.options.high).contains(&self.hens)                         | !(1..self.options.high).contains(&self.hens)                        |
            | hens < 4 or hens > 9 or open                  | state.hens < 4 \|\| state.hens > 9 \|\| state.open                              | state.hens >= 4 && state.hens <= 9 && !state.open                               | self.hens < 4 \|\| self.hens > 9 \|\| self.open                     | self.hens >= 4 && self.hens <= 9 && !self.open                      |
            | hens < low or eggs > 5                        | state.hens < state.options.low \|\| state.eggs > 5                              | state.hens >= state.options.low && state.eggs <= 5                              | self.hens < self.options.low \|\| self.eggs > 5                     | self.hens >= self.options.low && self.eggs <= 5                     |
            | length of nests < hens                        | state.nests.length < state.hens                                                 | state.nests.length >= state.hens                                                | self.nests.len() < self.hens                                        | self.nests.len() >= self.hens                                       |
            | smaller of hens and low is 2 and open         | Math.min(state.hens, state.options.low) === 2 && state.open                     | Math.min(state.hens, state.options.low) !== 2 \|\| !state.open                  | self.hens.min(self.options.low) == 2 && self.open                   | self.hens.min(self.options.low) != 2 \|\| !self.open                |

    Scenario: two numbers kept in different types are compared in the left one's, in rust
        Given the hyway topic:
            """
            # Barn asking

            ## full (?)

                Then give eggs >= hens
            """
        When I write the hyway item "full" in rust
        Then the written text should be:
            """
                /// # Panics
                ///
                /// When a number does not fit in the type it is turned into.
                #[must_use]
                pub fn is_full(&self) -> bool {
                    self.eggs >= i64::try_from(self.hens).expect("the number fits in an i64")
                }
            """

    Rule: Whether a condition holds for any or every item of a list

        Scenario Outline: <condition> in <language>
            Given the hyway topic:
                """
                # Barn asking

                ## fine (?)

                    Then give <condition>
                """
            When I write the hyway item "fine" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | condition                                              | language   | text                                                                   |
                | any _nest_ in nests where nest > hens                  | typescript | state.nests.some((nest) => nest > state.hens)                          |
                | any _nest_ in nests where nest > hens                  | rust       | self.nests.iter().copied().any(\|nest\| nest > self.hens)              |
                | not any _spot_ in yard where spot is door              | typescript | !state.yard.some((spot) => isSameGridPoint(spot, state.door))          |
                | not any _spot_ in yard where spot is door              | rust       | !self.yard.iter().copied().any(\|spot\| spot == self.door)             |
                | open and every _nest_ in nests where nest is 0         | typescript | state.open && state.nests.every((nest) => nest === 0)                  |
                | open and every _nest_ in nests where nest is 0         | rust       | self.open && self.nests.iter().copied().all(\|nest\| nest == 0)        |
                | not any _nest_ in nests where nest > 1 and nest < low  | typescript | !state.nests.some((nest) => nest > 1 && nest < state.options.low)      |
                | open or any _nest_ in nests where nest is 1 or open    | typescript | state.open \|\| state.nests.some((nest) => nest === 1 \|\| state.open) |

    Rule: The items of a list that a condition holds for

        Background:
            Given the hyway topic:
                """
                # Barn sorting

                ## far yard (%)

                    Providing list of *grid point*
                    Then give those _spot_ in yard where x of spot > 3 and spot is not door

                ## tidy (#)

                    Then set nests to those _nest_ in nests where nest < hens

                ## odd nests (%)

                    Providing list of *count*
                    Then let _odd_ be those _nest_ in nests where nest modulo 2 is 1
                    give odd
                """

        Scenario Outline: <item> in <language>
            When I write the hyway item "<item>" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | item      | language   | text                                                                                                          |
                | far yard  | typescript | return state.yard.filter((spot) => spot.x > 3 && !isSameGridPoint(spot, state.door));                         |
                | far yard  | rust       | self.yard.iter().copied().filter(\|&spot\| spot.x > 3 && spot != self.door).collect()                         |
                | tidy      | typescript | nests: state.nests.filter((nest) => nest < state.hens)                                                        |
                | tidy      | rust       | self.nests.retain(\|&nest\| nest < self.hens);                                                                |
                | odd nests | typescript | const odd = state.nests.filter((nest) => nest % 2 === 1);                                                     |
                | odd nests | rust       | let odd: Vec<_> = self.nests.iter().copied().filter(\|&nest\| nest % 2 == 1).collect();                       |
