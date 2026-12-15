@typescript @rust
Feature: Match tile group status
    The game is over once the move limit runs out or no swap can line anything up.
    An over game rejects every swap.

    Scenario: the last move ends the game
        Given the options
            | move limit | 1 |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |
        When I swap 2,4 with 3,4
        Then the status should be "over"
        And the over reason should be "out of moves"
        And the moves left should be "0"
        And the events should be "swap, clear, drop, over"

    Scenario: the game ends when no swap can line anything up
        Given the options
            | width  | 4 |
            | height | 4 |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D |
            | C | D | A | B |
            | B | C | D | A |
            | D | D | A | D |
        When I swap 2,3 with 3,3
        Then the board should be
            | E | F | E | D |
            | A | B | C | B |
            | C | D | A | A |
            | B | C | D | A |
        And the status should be "over"
        And the over reason should be "no matches"

    Scenario: an over game rejects swaps
        Given the options
            | move limit | 1 |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |
        And I swap 2,4 with 3,4
        When I swap 2,4 with 2,3
        Then the swap should be "rejected"

    Scenario: a playing game has no over reason
        When I start a new game with seed 3
        Then the over reason should be "none"
