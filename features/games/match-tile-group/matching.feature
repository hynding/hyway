@typescript @rust
Feature: Match tile group matching
    A line of at least "match size" tiles of one kind clears, however long it is, and lines that cross
    clear together. Each cleared tile scores 10 points times the chain: a refill that lines up new
    tiles clears them as chain 2, and so on.

    Scenario: a larger match size needs a longer line
        Given the options
            | match size | 4 |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |
        When I swap 2,4 with 3,4
        Then the swap should be "rejected"

    Scenario: four in a row clears with a match size of four
        Given the options
            | match size | 4 |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | C |
            | A | A | A | B | A |
        When I swap 3,4 with 4,4
        Then the board should be
            | E | F | E | F | B |
            | A | B | C | D | C |
            | B | C | D | B | D |
            | C | D | B | C | C |
            | D | B | C | D | B |
        And the score should be 40

    Scenario: crossing lines clear together
        Given the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | A | B | C |
            | C | D | A | C | D |
            | A | A | D | B | A |
            | B | C | A | D | C |
        When I swap 2,3 with 2,4
        Then the board should be
            | E | F | E | D | B |
            | A | B | F | B | C |
            | B | C | E | C | D |
            | C | D | C | B | A |
            | B | C | D | D | C |
        And the score should be 50

    Scenario: a refill that lines up new tiles clears them as the next chain
        Given the incoming tiles are "EEEFDFAB"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |
        When I swap 2,4 with 3,4
        Then the events should be "swap, clear, drop, clear, drop"
        And the incoming tiles from the "top" after drop 1 should be "FABFD"
        And the incoming tiles from the "top" after drop 2 should be "EEEFD"
        And the board should be
            | F | A | B | D | B |
            | A | B | C | B | C |
            | B | C | D | C | D |
            | C | D | B | D | A |
            | D | B | C | B | C |
        And the score should be 90
