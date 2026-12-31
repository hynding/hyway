@typescript @rust
Feature: Steps of a game's scenarios that a build refuses

    Every step a scenario takes has its meaning under the game's `## Steps`. One that has none is
    said by name when the game is built, not found out when its tests are run.

    Background:
        Given the project has each language's map
        And the project's file "hyway.yaml" is
            """
            hyway: 1
            """
        And the project's file "games/lamp/hyway/game.hyway" is
            """
            # Lamp

            A lamp that burns out.

            ## options (*)

                level: { type: count, default: 2 }

            ## mood (|)

                dim
                bright

            ## lamp state ($)

                options
                glow: count
                warmth: number
                mood

            ## Steps

                Given the options
                    fill options from the table
                Given a new lamp
                    do new lamp with options
                When the glow is set to _amount_
                    set glow to amount
                When the warmth is set to _amount_
                    set warmth to amount
                Then the lamp has _amount_ light(s)
                    expect glow is amount
                Then the lamp is/was at _amount_
                    expect glow is amount
                Then the mood should be _expected_
                    expect mood is expected
            """

    Rule: A step that is there in any way cucumber reads it is taken

        Scenario: every way of writing a step
            Given the project's file "games/lamp/hyway/new-lamp.hyway" is
                """
                # Lamp new lamp

                ## new lamp (+)

                    Where _options_
                    Then set glow to level
                    set warmth to 0
                    set mood to dim

                    Background:
                        Given the options
                            | level | 3 |

                    @slow
                    Scenario: numbers, words and texts
                        Given a new lamp
                        When the glow is set to -4
                        And the warmth is set to -0.5
                        # Given a comment
                        * the warmth is set to 2
                        Then the lamp has 1 light
                        And the lamp has 2 lights
                        But the lamp is at 2
                        And the lamp was at 2
                        And the mood should be "dim"
                        And the mood should be 'dim'

                    Rule: outlines are filled in

                        Scenario Outline: the mood is <mood>
                            Given a new lamp
                            When the glow is set to <glow>
                            Then the mood should be <mood>

                            Examples:
                                | glow | mood       |
                                | 1    | "dim"      |
                                | 2    | "a \| \"b" |

                            Examples: more
                                | mood     | glow |
                                | "bright" | 3    |
                """
            When I run the hyway command "build"
            Then the hyway command should have passed

        Scenario: a game with no steps has its tests written by hand
            Given the project's file "games/lamp/hyway/game.hyway" is
                """
                # Lamp

                ## options (*)

                    level: { type: count, default: 2 }

                ## lamp state ($)

                    options
                    glow: count
                """
            And the project's file "games/lamp/hyway/new-lamp.hyway" is
                """
                # Lamp new lamp

                ## new lamp (+)

                    Where _options_
                    Then set glow to level

                    Scenario: anything goes
                        Given a lamp of my own
                """
            When I run the hyway command "build"
            Then the hyway command should have passed

    Rule: A step that is not there is refused, with the word it is found by

        Scenario Outline: <what>
            Given the project's file "games/lamp/hyway/new-lamp.hyway" is
                """
                # Lamp new lamp

                ## new lamp (+)

                    Where _options_
                    Then set glow to level
                    set warmth to 0
                    set mood to dim

                    Scenario: a lamp
                        Given a new lamp
                        When the glow is set to 1
                        <step>
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                games/lamp: hyway cannot find the step "<missing>"
                """
            And the hyway command should have failed

            Examples:
                | what                                | step                               | missing                              |
                | a step nobody knows                 | Then the lamp sings                | Then the lamp sings                  |
                | one with more than a step says      | Then the lamp has 1 lights left    | Then the lamp has 1 lights left      |
                | one that starts like another        | Then please the lamp has 1 light   | Then please the lamp has 1 light     |
                | a word where a number goes          | Then the lamp has one light        | Then the lamp has one light          |
                | a part where a whole number goes    | And the glow is set to 1.5         | When the glow is set to 1.5          |
                | a text without its quotes           | Then the mood should be dim        | Then the mood should be dim          |
                | a number that ends in its point     | And the warmth is set to 1.        | When the warmth is set to 1.         |
                | none of the words to choose from    | Then the lamp will be at 2         | Then the lamp will be at 2           |
                | a step under another word           | Then the glow is set to 1          | Then the glow is set to 1            |

        Scenario: only the row of an outline that does not fit is told
            Given the project's file "games/lamp/hyway/new-lamp.hyway" is
                """
                # Lamp new lamp

                ## new lamp (+)

                    Where _options_
                    Then set glow to level
                    set warmth to 0
                    set mood to dim

                    Scenario Outline: a lamp
                        Given a new lamp
                        Then the lamp has <amount> lights

                        Examples:
                            | amount |
                            | 1      |
                            | two    |
                """
            When I run the hyway command "build"
            Then the hyway command should say
                """
                games/lamp: hyway cannot find the step "Then the lamp has two lights"
                """
