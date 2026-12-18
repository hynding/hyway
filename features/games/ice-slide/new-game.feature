@typescript @rust
Feature: Ice slide new game
    A new game generates a level from a seed: rocks at random, the piece on the ice, and gems only
    where a run of random slides from the start passed, so every level can be solved.
    The options are checked first.

    Scenario Outline: a new level can always be solved
        Given the options
            | width  | <width>  |
            | height | <height> |
            | rocks  | <rocks>  |
            | gems   | <gems>   |
        When I start a new game with seed <seed>
        Then the board should be <width> by <height>
        And the board should have <rocks> rocks
        And the gems left should be <gems>
        And the status should be "playing"
        When I follow the solution
        Then the status should be "won"
        And the moves should equal the par

        Examples:
            | width | height | rocks | gems | seed |
            | 8     | 8      | 10    | 5    | 0    |
            | 8     | 8      | 10    | 5    | 1    |
            | 8     | 8      | 20    | 8    | 2    |
            | 4     | 4      | 0     | 1    | 3    |
            | 6     | 10     | 15    | 6    | 4    |
            | 16    | 16     | 60    | 12   | 5    |

    Scenario: the defaults are an 8 by 8 board with 10 rocks and 5 gems
        When I start a new game with seed 7
        Then the board should be 8 by 8
        And the board should have 10 rocks
        And the gems left should be 5
        And the moves should be 0

    Scenario: the same seed gives the same level
        When I start two new games with seed 42
        Then both boards should be the same

    Scenario Outline: invalid options are rejected
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option | value | message                                 |
            | width  | 3     | width must be between 4 and 16          |
            | height | 17    | height must be between 4 and 16         |
            | gems   | 0     | gems must be between 1 and 12           |
            | gems   | 13    | gems must be between 1 and 12           |
            | rocks  | 33    | rocks must be at most half of the board |
