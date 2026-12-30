@typescript @rust
Feature: What a game writes with the wrappings of the library

    Every wrapping under `languages/hyway` is read, so a game may call any of them. These are
    the ones no game calls yet, or that say something other wrappings do not.

    Background:
        Given the hyway wrappings under "languages/hyway"
        And the hyway game:
            """
            # Yard

            ## options (*)

                tracks: { type: count, default: 8 }

            ## yard state ($)

                options
                marks: list of count
                direction

            ## Layout

                rust:
                    names:
                        random: "&mut impl Rng"
            """

    Rule: A call is written the way each language reaches the export

        Scenario Outline: <expression> in <language>
            Given the hyway topic:
                """
                # Yard calls

                ## asked (%)

                    Where _words_ is *text*
                    And _samples_ is list of list of *number*
                    And _random_
                    Providing <type>
                    Then give <expression>
                """
            When I write the hyway item "asked" in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | expression                           | type                    | language   | text                                                                                                        |
                | equal runs of marks, 2               | list of *equal run*     | typescript | getEqualRuns(state.marks, 2)                                                                                |
                | bootstrap sample of marks, 3, random | list of *count*         | rust       | bootstrap_sample(&self.marks, 3, random)                                                                    |
                | random index of marks, random        | *count* or nothing      | typescript | getRandomIndex(state.marks, random)                                                                         |
                | random index of marks, random        | *count* or nothing      | rust       | random_unoccupied_index(self.marks.len(), [], random)                                                       |
                | row matrix of marks, 4               | list of list of *count* | rust       | chunked_items(&self.marks, 4)                                                                               |
                | directions                           | list of *direction*     | typescript | [...DIRECTIONS]                                                                                             |
                | directions                           | list of *direction*     | rust       | Direction::ALL.to_vec()                                                                                     |
                | direction delta of direction         | *grid point*            | typescript | DIRECTION_DELTAS[state.direction]                                                                           |
                | direction delta of direction         | *grid point*            | rust       | stepped_point(GridPoint { x: 0, y: 0 }, self.direction)                                                     |
                | opposite direction of direction      | *direction*             | rust       | self.direction.opposite()                                                                                   |
                | average path length of tracks        | *number*                | typescript | getAveragePathLength(state.options.tracks)                                                                  |
                | number text of 0.5                   | *text*                  | typescript | String(0.5)                                                                                                 |
                | yaml from json of words, 2           | *text*                  | rust       | yaml_from_json(words, &YamlOptions { indent: 2, ..YamlOptions::default() }).expect("the text must be JSON") |
                | gini impurity of marks               | *number*                | rust       | gini_impurity(&self.marks)                                                                                  |

        Scenario: An export that one language lacks fails by name in the other
            Given the hyway topic:
                """
                # Yard columns

                ## columns (%)

                    Providing list of list of *count*
                    Then give column matrix of marks, tracks
                """
            Then writing the hyway item "columns" in rust should fail with "hyway cannot find the rust export of \"column matrix\""

    Rule: An export that several wrappings name is brought in once

        Background:
            Given the hyway topic:
                """
                # Yard forests

                ## guesses (%)

                    Where _samples_ is list of list of *number*
                    And _random_
                    Providing list of *count*
                    Then give forest votes of first of samples, samples, marks, 5, random

                ## ways (%)

                    Providing list of *direction*
                    Then give directions
                """

        Scenario Outline: <case> in <language>
            When I write the hyway file in <language>
            Then the written text should hold:
                """
                <text>
                """

            Examples:
                | case                                  | language   | text                                                                                             |
                | what two calls name beside the export | typescript | import { DIRECTIONS, getRandomForest, getRandomForestVotes, getRequiredItem } from "hyway/core"; |
                | what two calls name beside the export | rust       | use hyway_core::machine_learning::random_forests::{RandomForest, RandomForestOptions};           |
                | a type that a call names too          | rust       | RandomForestOptions};\n\npub use hyway_core::math::geometry::Direction;                          |

    Rule: A phrase the game defines is its own item, whatever the library calls by it

        Scenario: A constant with the phrase of a wrapping
            Given the hyway topic:
                """
                # Yard features

                ## feature count = 3

                How many features a mark has.

                ## all features (%)

                    Providing *count*
                    Then give feature count * 2
                """
            When I write the hyway item "all features" in rust
            Then the written text should hold:
                """
                FEATURE_COUNT * 2
                """

    Rule: Rust copies a wrapped type only when the fields its wrapping lists can be copied

        Scenario: The trees of a forest are lent
            Given the hyway topic:
                """
                # Yard paths

                ## paths (%)

                    Where _samples_ is list of list of *number*
                    And _random_
                    Providing list of *number*
                    Then let _forest_ be grown isolation forest of samples, 5, random
                    give each _tree_ in trees of forest as path length of tree, first of samples
                """
            When I write the hyway item "paths" in rust
            Then the written text should hold:
                """
                forest.trees.iter().map(|tree|
                """

        Scenario Outline: A state that holds <type> derives <derives>
            Given the hyway game:
                """
                # Yard

                ## options (*)

                    tracks: { type: count, default: 8 }

                ## yard state ($)

                    options
                    kept: <type>
                """
            And the hyway topic:
                """
                # Yard keeping

                ## busy (?)

                    Then give tracks is 1
                """
            When I write the hyway file in rust
            Then the written text should hold:
                """
                #[derive(<derives>)]
                pub struct YardState {
                """

            Examples:
                | type             | derives                           |
                | grid point       | Clone, Copy, Debug, PartialEq, Eq |
                | varied grid plan | Clone, Debug, PartialEq, Eq       |
                | json value       | Clone, Debug, PartialEq           |
