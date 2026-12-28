@typescript @rust
Feature: Match tile group status
    The game is over once the move limit runs out or no swap can line anything up. An over game
    rejects every swap.

    Scenario: the last move ends the game
        Given the options
            | move limit | 1 |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 0 |
            | 0 | 0 | 1 | 0 | 2 |
        When I swap "2,4" with "3,4"
        Then the status should be "over"
        And the over reason should be "moves spent"
        And the moves left should be 0
        And the events should be "swap,clear,drop,over"

    Scenario: the game ends when no swap can line anything up
        Given the options
            | width  | 4 |
            | height | 4 |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 |
            | 2 | 3 | 0 | 1 |
            | 1 | 2 | 3 | 0 |
            | 3 | 3 | 0 | 3 |
        When I swap "2,3" with "3,3"
        Then the board should be
            | 4 | 5 | 4 | 3 |
            | 0 | 1 | 2 | 1 |
            | 2 | 3 | 0 | 0 |
            | 1 | 2 | 3 | 0 |
        And the status should be "over"
        And the over reason should be "stuck"

    Scenario: an over game rejects swaps
        Given the options
            | move limit | 1 |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 0 |
            | 0 | 0 | 1 | 0 | 2 |
        When I swap "2,4" with "3,4"
        And I swap "2,4" with "2,3"
        Then the events should be "reject"

    Scenario: a playing game has no over reason
        When I start a new game with seed 3
        Then the over reason should be "none"
