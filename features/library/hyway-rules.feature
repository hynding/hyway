@typescript @rust
Feature: Rules a hyway file hands to a library function

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Rink

            ## options (*)

                limit: { type: count, default: 8 }

            ## rink state ($)

                options
                piece: grid point
                ice: list of grid point
                path: list of grid point
                door: count
            """

    Rule: A sentence under a call hands it a rule

        Background:
            Given the hyway topic:
                """
                # Rink sliding

                ## slide path (%)

                    Where _direction_
                    Providing list of *grid point*
                    Then give open path of piece, direction
                        where _point_ is open when ice has point

                ## stone path (%)

                    Where _direction_
                    Providing list of *grid point*
                    Then let _found_ be open path of piece, direction
                        where _point_ is open unless ice has point
                    give found

                ## slide (#)

                    Where _direction_
                    Then set path to open path of piece, direction
                        where _point_ is open when ice has point

                ## way out (%)

                    Providing list of *count* or nothing
                    Then let _graph_ be a step graph with node count -> limit, step count -> 2, start -> 0
                    give shortest steps of graph
                        where next node of _node_, _step_ is smaller of node + step and door
                        where _node_ is goal when node is door

                ## way back (%)

                    Providing list of *count* or nothing
                    Then let _graph_ be a step graph with node count -> limit, step count -> 2, start -> 0
                    give shortest steps of graph
                        where _node_ is goal when node is door
                        where next node of _node_, _step_ is smaller of node + step and door
                """

        Scenario Outline: a rule that answers yes or no is written as a function, in typescript: <item>
            When I write the hyway item "<item>" in typescript
            Then the written text should be:
                """
                export function <name>(state: RinkState, direction: Direction): GridPoint[] {
                  <first>
                }
                """

            Examples:
                | item       | name         | first                                                                                                                                     |
                | slide path | getSlidePath | return getOpenPath(state.piece, direction, (point) => state.ice.some((each) => isSameGridPoint(each, point)));                            |
                | stone path | getStonePath | const found = getOpenPath(state.piece, direction, (point) => !state.ice.some((each) => isSameGridPoint(each, point)));\n  return found; |

        Scenario: a rule that answers yes or no is written as a closure, in rust
            When I write the hyway item "slide path" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn slide_path(&self, direction: Direction) -> Vec<GridPoint> {
                        open_path(self.piece, direction, |point| self.ice.contains(&point))
                    }
                """

        Scenario: unless turns the answer around, in rust
            When I write the hyway item "stone path" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn stone_path(&self, direction: Direction) -> Vec<GridPoint> {
                        let found = open_path(self.piece, direction, |point| !self.ice.contains(&point));
                        found
                    }
                """

        Scenario: a field is set to what a call with a rule gives, in typescript
            When I write the hyway item "slide" in typescript
            Then the written text should be:
                """
                export function slide(state: RinkState, direction: Direction): RinkState {
                  return { ...state, path: getOpenPath(state.piece, direction, (point) => state.ice.some((each) => isSameGridPoint(each, point))) };
                }
                """

        Scenario: a field is set to what a call with a rule gives, in rust
            When I write the hyway item "slide" in rust
            Then the written text should be:
                """
                    pub fn slide(&mut self, direction: Direction) {
                        self.path = open_path(self.piece, direction, |point| self.ice.contains(&point));
                    }
                """

        Scenario Outline: a rule may answer yes or no about two things, in <language>
            Given the hyway topic:
                """
                # Rink pairing

                ## couples (%)

                    Providing list of list of *grid point*
                    Then give joined pairs of ice
                        where _first_, _second_ are joined when x of first is x of second
                """
            When I write the hyway item "couples" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                                     |
                | typescript | return getJoinedPairs(state.ice, (first, second) => first.x === second.x); |
                | rust       | joined_pairs(&self.ice, \|first, second\| first.x == second.x)           |

        Scenario Outline: the rules of one call go where the function takes them, in typescript: <item>
            When I write the hyway item "<item>" in typescript
            Then the written text should be:
                """
                export function <name>(state: RinkState): number[] | null {
                  const graph = { nodeCount: state.options.limit, stepCount: 2, start: 0 };
                  return getShortestSteps(graph, (node, step) => Math.min(node + step, state.door), (node) => node === state.door);
                }
                """

            Examples:
                | item     | name       |
                | way out  | getWayOut  |
                | way back | getWayBack |

        Scenario Outline: the rules of one call go where the function takes them, in rust: <item>
            When I write the hyway item "<item>" in rust
            Then the written text should be:
                """
                    #[must_use]
                    pub fn <name>(&self) -> <steps> {
                        let graph = StepGraph { node_count: self.options.limit, step_count: 2, start: 0 };
                        shortest_steps(graph, |node, step| (node + step).min(self.door), |node| node == self.door)
                    }
                """

            Examples:
                | item     | name     | steps              |
                | way out  | way_out  | Option<Vec<usize>> |
                | way back | way_back | Option<Vec<usize>> |

    Rule: A rule can give any value the function asks for

        Background:
            Given the hyway wrapping:
                """
                # moved piece (%)

                    Where _start_ is *grid point*
                    And _next_ is rule of *grid point* giving *grid point*
                    And _count_ is *count*
                    Providing *grid point*

                    Wraps
                        In typescript, getMovedPiece from hyway/core
                        In rust, moved_piece from hyway_core::rinks
                            taking _count_ as u32
                            because a rink is small
                """
            And the hyway topic:
                """
                # Rink moving

                ## turned piece (%)

                    Providing *grid point*
                    Then give moved piece of piece, 3
                        where next of _point_ is a grid point with x -> y of point, y -> door
                """

        Scenario: a new value stands in brackets, in typescript
            When I write the hyway item "turned piece" in typescript
            Then the written text should be:
                """
                export function getTurnedPiece(state: RinkState): GridPoint {
                  return getMovedPiece(state.piece, (point) => ({ x: point.y, y: state.door }), 3);
                }
                """

        Scenario: numbers in a rule are turned into the type they are wanted in, in rust
            When I write the hyway item "turned piece" in rust
            Then the written text should be:
                """
                    /// # Panics
                    ///
                    /// When a number does not fit in the type it is turned into.
                    #[must_use]
                    pub fn turned_piece(&self) -> GridPoint {
                        moved_piece(self.piece, |point| GridPoint { x: point.y, y: i32::try_from(self.door).expect("the number fits in an i32") }, 3)
                    }
                """

    Rule: A library function takes as many rules as it says, for any type of its own

        Background:
            Given the hyway topic:
                """
                # Rink rounds

                ## round (@)

                    laps: list of count

                ## tried laps (%)

                    Where _round_
                    Providing list of *count*
                    Then give each _lap_ in laps of round as lap + 1

                ## next round (%)

                    Where _round_
                    And _lap_ is *count*
                    Providing *round*
                    Then give round with laps -> lap followed by laps of round

                ## best laps (%)

                    Where _round_
                    Providing list of *count* or nothing
                    Then give depth first steps of round, limit
                        where steps of _node_ is tried laps of node
                        where next node of _node_, _lap_ is next round of node, lap
                        where _node_ is goal when length of laps of node is door
                        where key of _node_ is length of laps of node
                """

        Scenario Outline: the rules read the function's own types from what it is called with, in <language>
            When I write the hyway item "best laps" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | language   | text                                                              |
                | typescript | getSteps: (node) => getTriedLaps(node)                            |
                | typescript | getNextNode: (node, lap) => getNextRound(node, lap)               |
                | typescript | isGoal: (node) => node.laps.length === state.door                 |
                | rust       | steps: \|node: &Round\| Self::tried_laps(node)                    |
                | rust       | next_node: \|node: &Round, lap\| Self::next_round(node, lap)      |
                | rust       | is_goal: \|node: &Round\| node.laps.len() == self.door            |

    Rule: A line under a sentence that hands no rule fails by name

        Scenario Outline: <case>
            Given the hyway topic:
                """
                # Rink sliding

                ## slide path (%)

                    Where _direction_
                    Providing list of *grid point*
                    Then <sentence>
                        <line>
                    give path
                """
            Then writing the hyway item "slide path" in typescript should fail with '<message>'
            And writing the hyway item "slide path" in rust should fail with '<message>'

            Examples:
                | case                                       | sentence                                   | line                                         | message                                                                                                   |
                | a rule the function does not take          | let _found_ be open path of piece, direction | where _point_ is closed when ice has point | hyway cannot hand "open path" the rule "closed": it takes no such rule                                    |
                | a rule under a function that takes none    | let _found_ be stepped point of piece, direction | where _point_ is open when ice has point | hyway cannot hand "stepped point" the rule "open": it takes no such rule                              |
                | a rule that names too many things          | let _found_ be open path of piece, direction | where open of _point_, _step_ is yes       | hyway cannot write the rule "open": it is not a rule of grid point giving yes or no                       |
                | a line that is no rule                     | let _found_ be open path of piece, direction | give nothing                               | hyway cannot read this sentence yet: "give nothing"                                                       |
                | a rule under a sentence that calls nothing | let _found_ be piece                       | where _point_ is open when ice has point     | hyway cannot read this sentence yet: "where _point_ is open when ice has point"                           |
                | a rule under a sentence with no value      | stop when door is 0                        | where _point_ is open when ice has point     | hyway cannot read this sentence yet: "where _point_ is open when ice has point"                           |

        Scenario Outline: a call without a rule its function takes, in <language>
            Given the hyway topic:
                """
                # Rink sliding

                ## slide path (%)

                    Where _direction_
                    Providing list of *grid point*
                    Then give open path of piece, direction
                """
            Then writing the hyway item "slide path" in <language> should fail with 'hyway cannot call "open path" without its rule "open"'

            Examples:
                | language   |
                | typescript |
                | rust       |

        Scenario: a rule that answers yes or no where another value is wanted
            Given the hyway topic:
                """
                # Rink sliding

                ## way out (%)

                    Providing list of *count* or nothing
                    Then let _graph_ be a step graph with node count -> limit, step count -> 2, start -> 0
                    give shortest steps of graph
                        where _node_ is next node when node is door
                        where _node_ is goal when node is door
                """
            Then writing the hyway item "way out" in typescript should fail with 'hyway cannot write the rule "next node": it is not a rule of count, count giving count'

        Scenario: an item of a game that takes a rule
            Given the hyway topic:
                """
                # Rink sliding

                ## asked path (%)

                    Where _open_ is rule of *grid point* giving yes or no
                    Providing list of *grid point*
                    Then give path
                """
            Then writing the hyway item "asked path" in typescript should fail with 'hyway cannot write "asked path" yet'
