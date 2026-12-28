@typescript @rust
Feature: Match tile group matching
    A line of at least `match size` tiles of one kind clears, however long it is, and lines that
    cross clear together. Each cleared tile scores 10 points times the chain: a refill that lines
    up new tiles clears them as chain 2, and so on.

    Scenario: a larger match size needs a longer line
        Given the options
            | match size | 4 |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 0 |
            | 0 | 0 | 1 | 0 | 2 |
        When I swap "2,4" with "3,4"
        Then the events should be "reject"

    Scenario: four in a row clears with a match size of four
        Given the options
            | match size | 4 |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 2 |
            | 0 | 0 | 0 | 1 | 0 |
        When I swap "3,4" with "4,4"
        Then the board should be
            | 4 | 5 | 4 | 5 | 1 |
            | 0 | 1 | 2 | 3 | 2 |
            | 1 | 2 | 3 | 1 | 3 |
            | 2 | 3 | 1 | 2 | 2 |
            | 3 | 1 | 2 | 3 | 1 |
        And the score should be 40

    Scenario: crossing lines clear together
        Given the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 0 | 1 | 2 |
            | 2 | 3 | 0 | 2 | 3 |
            | 0 | 0 | 3 | 1 | 0 |
            | 1 | 2 | 0 | 3 | 2 |
        When I swap "2,3" with "2,4"
        Then the board should be
            | 4 | 5 | 4 | 3 | 1 |
            | 0 | 1 | 5 | 1 | 2 |
            | 1 | 2 | 4 | 2 | 3 |
            | 2 | 3 | 2 | 1 | 0 |
            | 1 | 2 | 3 | 3 | 2 |
        And the score should be 50

    Scenario: a refill that lines up new tiles clears them as the next chain
        Given the incoming tiles are "4,4,4,5,3,5,0,1"
        And the board
            | 0 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 1 | 2 |
            | 2 | 3 | 1 | 2 | 3 |
            | 3 | 1 | 2 | 3 | 0 |
            | 0 | 0 | 1 | 0 | 2 |
        When I swap "2,4" with "3,4"
        Then the events should be "swap,clear,drop,clear,drop"
        And the incoming tiles after drop 1 should be "5,0,1,5,3"
        And the incoming tiles after drop 2 should be "4,4,4,5,3"
        And the board should be
            | 5 | 0 | 1 | 3 | 1 |
            | 0 | 1 | 2 | 1 | 2 |
            | 1 | 2 | 3 | 2 | 3 |
            | 2 | 3 | 1 | 3 | 0 |
            | 3 | 1 | 2 | 1 | 2 |
        And the score should be 90
