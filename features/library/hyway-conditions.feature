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

    Rule: Numbers that are about the same, and counts that are multiples of another

        Background:
            Given the hyway game:
                """
                # Kiln

                ## options (*)

                    glow: { type: number, default: 8.0 }
                    steps: { type: list of number, default: "1, 2.5" }
                    shelves: { type: count, default: 4 }

                ## kiln state ($)

                    options
                    heat: number
                    pots: count
                    spare: count or nothing
                    marks: list of count or nothing
                """

        Scenario Outline: <condition> in <language>
            Given the hyway topic:
                """
                # Kiln asking

                ## fine (?)

                    Then give <condition>
                """
            When I write the hyway item "fine" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | condition                                 | language   | text                                                                        |
                | heat is about glow                        | typescript | return Math.abs(state.heat - state.options.glow) < 0.001;                   |
                | heat is about glow                        | rust       | (self.heat - self.options.glow).abs() < 0.001                               |
                | heat is about 3                           | rust       | (self.heat - 3.0).abs() < 0.001                                             |
                | not heat is about glow - 1                | typescript | return Math.abs(state.heat - (state.options.glow - 1)) >= 0.001;            |
                | not heat is about glow - 1                | rust       | (self.heat - (self.options.glow - 1.0)).abs() >= 0.001                      |
                | pots modulo shelves is 0                  | typescript | return state.pots % state.options.shelves === 0;                            |
                | pots modulo shelves is 0                  | rust       | self.pots.is_multiple_of(self.options.shelves)                              |
                | pots modulo shelves is not 0              | rust       | !self.pots.is_multiple_of(self.options.shelves)                             |
                | pots modulo shelves is 1                  | rust       | self.pots % self.options.shelves == 1                                       |

        Scenario Outline: only a number may be about another, in <language>
            Given the hyway topic:
                """
                # Kiln asking

                ## fine (?)

                    Then give pots is about 3
                """
            Then writing the hyway item "fine" in <language> should fail with 'hyway can say "is about" only of a number, and this is count'

            Examples:
                | language   |
                | typescript |
                | rust       |

        Scenario: a field of the state that is there for the rest of its block has a name there in rust
            Given the hyway topic:
                """
                # Kiln counting

                ## total (%)

                    Providing *count*
                    Then give pots when spare is nothing
                    give pots + spare

                ## marked (%)

                    Providing *count* or nothing
                    Then give nothing when marks is nothing
                    give length of marks

                ## left (%)

                    Providing *count*
                    Then when pots > 3
                        when marks is nothing
                            give 0
                        give length of marks
                    give 1 when marks is nothing
                    give 2
                """
            When I write the hyway item "total" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn total(&self) -> usize {
                        let Some(spare) = self.spare else {
                            return self.pots;
                        };
                        self.pots + spare
                    }
                """
            When I write the hyway item "marked" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn marked(&self) -> Option<usize> {
                        let marks = self.marks.as_ref()?;
                        Some(marks.len())
                    }
                """
            When I write the hyway item "left" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn left(&self) -> usize {
                        if self.pots > 3 {
                            let Some(marks) = &self.marks else {
                                return 0;
                            };
                            return marks.len();
                        }
                        if self.marks.is_none() {
                            return 1;
                        }
                        2
                    }
                """

        Scenario: a whole default of a number has a point in rust
            When I write the hyway file in rust
            Then the written text should hold:
                """
                glow: 8.0,
                """
            And the written text should hold:
                """
                steps: vec![1.0, 2.5],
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
