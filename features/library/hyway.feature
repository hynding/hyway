@typescript
Feature: The hyway language

    Rule: A topic file writes the feature file its game already has

        Scenario: snake steering writes its feature
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/steering.hyway"
            When I write the feature of the hyway topic for "typescript,rust"
            Then the written text should be the file "features/games/snake/steering.feature"

    Rule: A transition is written as the code its game already has

        Scenario Outline: set direction is written as snake's own <language>
            Given the hyway game "games/snake/hyway/game.hyway" with its topic "games/snake/hyway/steering.hyway"
            And the hyway wrappings under "languages/hyway"
            When I write the hyway item "set direction" in <language>
            Then the file "<file>" should hold the written text

            Examples:
                | language   | file                                |
                | typescript | games/snake/typescript/src/index.ts |
                | rust       | games/snake/rust/src/lib.rs         |

    Rule: Each sentence is written in each language's own way

        Background:
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    limit: { type: count, default: 3 }

                ## mode (|)

                    off: Dark.
                    on:
                        about: Lit.
                        rust: Lit

                ## lamp state ($)

                    mode
                    presses: list of count
                    locked: yes or no

                ## Layout

                    typescript:
                        names:
                            mode: LampMode
                """
            And the hyway wrapping:
                """
                # within limit (?)

                    Where _value_ is *count*
                    And _limit_ is *count*

                    Wraps
                        In typescript, isWithinLimit from hyway/core
                        In rust, is_within_limit from hyway_core::math
                """
            And the hyway topic:
                """
                # Lamp switching

                ## press (~#)

                Press the switch.

                    Where _count_
                    And _wanted_ is *mode*
                    Providing yes or no
                    Then give no when locked
                    give no unless mode is off
                    give no when mode is on or locked
                    give no unless mode is wanted or mode is on
                    give no unless within limit of count, limit
                    add count to presses
                    set mode to on
                    set locked to yes
                    give yes

                ## reset (#)

                    Then set mode to off
                """

        Scenario: typescript returns the next state, and the same state when it leaves early
            When I write the hyway item "press" in typescript
            Then the written text should be:
                """
                /**
                 * Press the switch.
                 */
                function press(state: LampState, count: number, wanted: LampMode): LampState {
                  if (state.locked) return state;
                  if (state.mode !== "off") return state;
                  if (state.mode === "on" || state.locked) return state;
                  if (state.mode !== wanted && state.mode !== "on") return state;
                  if (!isWithinLimit(count, state.options.limit)) return state;
                  return { ...state, presses: [...state.presses, count], mode: "on", locked: true };
                }
                """

        Scenario: rust changes the state in place and returns what the item provides
            When I write the hyway item "press" in rust
            Then the written text should be:
                """
                    /// Press the switch.
                    fn press(&mut self, count: usize, wanted: Mode) -> bool {
                        if self.locked {
                            return false;
                        }
                        if self.mode != Mode::Off {
                            return false;
                        }
                        if self.mode == Mode::Lit || self.locked {
                            return false;
                        }
                        if self.mode != wanted && self.mode != Mode::Lit {
                            return false;
                        }
                        if !is_within_limit(count, self.options.limit) {
                            return false;
                        }
                        self.presses.push(count);
                        self.mode = Mode::Lit;
                        self.locked = true;
                        true
                    }
                """

        Scenario: a public transition with no description and nothing to provide, in typescript
            When I write the hyway item "reset" in typescript
            Then the written text should be:
                """
                export function reset(state: LampState): LampState {
                  return { ...state, mode: "off" };
                }
                """

        Scenario: a public transition with no description and nothing to provide, in rust
            When I write the hyway item "reset" in rust
            Then the written text should be:
                """
                    pub fn reset(&mut self) {
                        self.mode = Mode::Off;
                    }
                """

    Rule: What cannot be written yet fails by name

        Background:
            Given the hyway game:
                """
                # Lamp

                ## options (*)

                    limit: { type: count, default: 3 }

                ## mode (|)

                    off: Dark.
                    on: Lit.

                ## lamp state ($)

                    mode
                    presses: list of count
                    locked: yes or no
                """
            And the hyway wrapping:
                """
                # within limit (?)

                    Where _value_ is *count*
                    And _limit_ is *count*

                    Wraps
                        In typescript, isWithinLimit from hyway/core
                        In rust, is_within_limit from hyway_core::math
                """

        Scenario Outline: <case>
            Given the hyway topic:
                """
                # Lamp switching

                ## unwrapped (?)

                    Where _count_

                ## press (#)

                    Where _count_
                    Providing yes or no
                    Then <sentence>
                """
            Then writing the hyway item "<item>" in <language> should fail with '<message>'

            Examples:
                | case                                 | sentence                           | item  | language   | message                                                |
                | an item that is not there            | give yes                           | jump  | typescript | hyway cannot find an item called "jump"                |
                | a sentence the reader does not know  | stop                               | press | typescript | hyway cannot read this sentence yet: "stop"            |
                | an item that is not a transition     | give yes                           | mode  | typescript | hyway cannot write "mode" yet                          |
                | a change under a guard               | add count to presses when locked   | press | rust       | hyway cannot write "press" yet                         |
                | a name out of scope, in typescript   | give no when missing               | press | typescript | hyway cannot find the name "missing"                   |
                | a name out of scope, in rust         | give no when missing               | press | rust       | hyway cannot find the name "missing"                   |
                | a phrase with no typescript export   | give no when unwrapped of count    | press | typescript | hyway cannot find the typescript export of "unwrapped" |
                | a phrase with no rust export         | give no when unwrapped of count    | press | rust       | hyway cannot find the rust export of "unwrapped"       |

        Scenario Outline: a condition too long for one line cannot be laid out yet in <language>
            Given the hyway topic:
                """
                # Lamp switching

                ## press (#)

                    Where _count_
                    Providing yes or no
                    Then give no when within limit of count, limit or within limit of limit, count or locked or locked
                """
            Then writing the hyway item "press" in <language> should fail with '<message>'

            Examples:
                | language   | message                                                                                                                                                                  |
                | typescript | hyway cannot lay out this line yet: "if (isWithinLimit(count, state.options.limit) \|\| isWithinLimit(state.options.limit, count) \|\| state.locked \|\| state.locked) {" |
                | rust       | hyway cannot lay out this line yet: "if is_within_limit(count, self.options.limit) \|\| is_within_limit(self.options.limit, count) \|\| self.locked \|\| self.locked {"   |

        Scenario Outline: a game with no <kind> cannot be written from
            Given the hyway game:
                """
                # Lamp

                ## <heading>

                    limit: { type: count, default: 3 }
                """
            And the hyway topic:
                """
                # Lamp switching

                ## reset (#)

                    Then set limit to limit
                """
            Then writing the hyway item "reset" in typescript should fail with "<message>"

            Examples:
                | kind    | heading        | message                                |
                | state   | options (*)    | hyway cannot find the game's state     |
                | options | lamp state ($) | hyway cannot find the game's options   |
