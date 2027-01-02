@typescript
Feature: What an editor of hyway files is told

    An editor shows what is wrong with a game while it is being written, each problem at its line,
    lists what a file holds and offers phrases that fit. It asks the toolchain for all of it, so
    that what it says is what `hyway build` does.

    Rule: A game's report holds its written-out files, or the problems that keep them from being written

        Scenario: A game that can be written
            Given the hyway files of "games/snake"
            When I report on the game
            Then the game should have no problems
            And the report should hold the file "games/snake/typescript/src/index.ts"
            And the report should hold the file "features/games/snake/movement.feature"

        Scenario: A warning leaves a game's files written
            Given the hyway files of "games/snake"
            And the line "set food to spot" of "eating.hyway" is changed to "set food to first of each _next head_ in snake as next head"
            When I report on the game
            Then the game should have no problems
            And the report should hold the file "games/snake/typescript/src/index.ts"
            And the game's warnings should be, at the changed line:
                """
                the name "next head" hides the function "next head" here: give it another name
                """

        Scenario Outline: <what>
            Given the hyway files of "games/snake"
            And the line "<line>" of "<file>" is changed to "<changed>"
            When I report on the game
            Then the game's problems should be, at the changed line:
                """
                <problem>
                """
            And the report should hold no files

            Examples:
                | what                      | file           | line                                                      | changed                                                  | problem                                                     |
                | A sentence nobody knows   | movement.hyway | set input queue to input queue without its first          | frobnicate the queue                                     | hyway cannot read this sentence yet: "frobnicate the queue" |
                | An item that is not there | movement.hyway | do take queued direction                                  | do take a direction                                      | hyway cannot find an item called "take a direction"         |
                | A wrapping that is not    | movement.hyway | give stepped when point in grid of stepped, width, height | give stepped when pont in grid of stepped, width, height | hyway cannot find the typescript export of "pont in grid"   |
                | A name inside longer ones | movement.hyway | set score to 0                                            | set score to mid                                         | hyway cannot find the name "mid"                            |
                | A step's meaning          | game.hyway     | set food to a grid point with x, y                        | set foood to a grid point with x, y                      | hyway cannot find the field "foood" of the state            |
                | A step's sentence         | game.hyway     | do start                                                  | begin                                                    | hyway cannot read this sentence yet: "begin"                |
                | Fields that are not YAML  | game.hyway     | score: { type: count, rust: u32 }                         | score: { type: count, rust: u32 } }                      | bad indentation of a mapping entry                          |
                | An event that is not there | movement.hyway | emit move with head -> next, tail                         | emit mve with head -> next, tail                         | hyway cannot find the event "mve"                           |
                | A topic that is not there | game.hyway     | topics: movement, steering, eating, collisions            | topics: moving, steering, eating                         | hyway cannot find the topic "moving"                        |

        Scenario: Each item that cannot be written is a problem of its own
            Given the hyway files of "games/snake"
            And the line "food: grid point or nothing" of "game.hyway" is changed to "food: grd point or nothing"
            When I report on the game
            Then the game's problems should be:
                | file           | line             | problem                                                                           |
                | eating.hyway   | set food to spot | hyway cannot write "set food to spot": the value is a grid point, not a grd point |
                | movement.hyway | set food to spot | hyway cannot write "set food to spot": the value is a grid point, not a grd point |

        Scenario: A picture's shape, whose blank the message fills in
            Given the hyway files of "games/snake"
            And the line "circle at 68 across, {side} down, 12 round, filled white" of "pictures.hyway" is changed to "circel at 68 across, {side} down, 12 round, filled white"
            When I report on the game
            Then the game's problems should be, at the changed line:
                """
                hyway cannot draw "circel at 68 across, 30 down, 12 round, filled white"
                """

        Scenario: Each picture that is shown and not drawn is a problem of its own
            Given the hyway files of "games/snake"
            And the line "draw food at food when food is not nothing" of "page.hyway" is changed to "draw fod at food when food is not nothing"
            And the line "restart: restart" of "page.hyway" is changed to "tick: tick"
            When I report on the game
            Then the game's problems should be:
                | file       | line                                      | problem                                                          |
                | page.hyway | tick: tick                                | hyway cannot find the picture "icon tick" of the button "tick"   |
                | page.hyway | draw fod at food when food is not nothing | hyway cannot find the picture "fod"                              |

        Scenario: Each step with no meaning is a problem of its own
            Given the hyway files of "games/snake"
            And the line "And the score should be 10" of "eating.hyway" is changed to "And the score should be ten"
            And the line "Scenario: the snake moves forward one cell per tick" of "movement.hyway" is changed to "Given a snake"
            When I report on the game
            Then the game's problems should be:
                | file           | line                        | problem                                                    |
                | eating.hyway   | And the score should be ten | hyway cannot find the step "Then the score should be ten"  |
                | movement.hyway | Given a snake               | hyway cannot find the step "Given a snake"                 |

        Scenario: A game with no game file
            Given the hyway files of "games/snake" without "game.hyway"
            When I report on the game
            Then the game's problems should be:
                | file       | line | problem                         |
                | game.hyway |      | no games/snake/hyway/game.hyway |

    Rule: A file's outline is its headings, each with its kind and line

        Scenario: Titles, items and sections
            When I outline the hyway file:
                """
                ---
                # a comment, not a heading
                hyway: 1
                ---

                # Lamp glowing

                ## dim (~#)

                    Then set level to 0

                ## brightest = 9

                ## Scenarios
                """
            Then the outline should be:
                | level | phrase       | kind | line |
                | 1     | Lamp glowing |      | 6    |
                | 2     | dim          | #    | 8    |
                | 2     | brightest    | =    | 12   |
                | 2     | Scenarios    |      | 14   |

    Rule: What is offered fits the place it would be written in

        Background:
            Given the hyway wrapping:
                """
                # point in grid (?)

                Whether `point` lies in the grid.

                    Where _point_ is *grid point*
                    And _width_ is *count*
                    Providing yes or no

                    Wraps
                        In typescript, isPointInGrid from hyway/core
                """
            And the hyway game:
                """
                # Lamp

                ## status (|)

                    lit
                    dark

                ## event (!)

                    go out:
                        why: status
                    go on

                ## lamp state ($)

                    level:
                        type: count
                        about: From dark to bright.
                    status

                ## Steps

                    Given the lamp is _status_
                        set status to status
                    Then the level should be _expected_
                        expect level is expected
                """
            And the hyway topic:
                """
                # Lamp glowing

                ## dim (#)

                Turns the lamp down.

                    Where _amount_ is *count*
                    Then set level to 0
                """
            And the game's other topic:
                """
                # Lamp pictures

                ## lamp (&)

                    100 wide, 100 high
                """

        Scenario Outline: <where>
            When I write as far as:
                """
                ## glow (#)

                Turns the lamp up, or down.

                    Where _least level_ is *count*
                    <line>
                """
            Then the editor should be offered "<offered>" for "<typed>"

            Examples:
                | where                         | line                     | offered            | typed      |
                | A type after its mark         | And _point_ is *co       | count*             | co         |
                | A second type on a line       | Providing *count* or *st | status*            | st         |
                | A field's type                | room: sta                | status             | sta        |
                | A transition after do         | do d                     | dim                | d          |
                | An event after emit           | Then emit go             | go out, go on      | go         |
                | A picture after draw          | draw l                   | lamp               | l          |
                | How a sentence starts         | se                       | set                | se         |
                | A name, then a field          | let _x_ be le            | least level, level | le         |
                | A phrase with spaces in it    | give no when point in g  | point in grid      | point in g |
                | A word of a choice            | when status is li        | lit                | li         |
                | Nothing for what is all there | set level                |                    |            |

        Scenario: A step in a scenario
            When I write as far as:
                """
                ## Scenarios

                    Scenario: a lamp that is lit
                        Given the la
                """
            Then the editor should be offered "the lamp is _status_" for "the la"

        Scenario Outline: Nothing in <where>
            When I write as far as:
                """
                <line>
                """
            Then the editor should be offered "" for ""

            Examples:
                | where     | line         |
                | prose     | It will do d |
                | a heading | ## di        |

        Scenario: What is said of an item and of a field
            Then "point in grid" should be offered with "with point, width, giving yes or no. Whether `point` lies in the grid."
            And "level" should be offered with "From dark to bright."

        Scenario: A file that cannot be read yet does not stop the others from being offered
            Given the game's other topic:
                """
                # Lamp shade

                ## shade (@)

                    size: { type: count
                """
            When I write as far as:
                """
                    do d
                """
            Then the editor should be offered "dim" for "d"
