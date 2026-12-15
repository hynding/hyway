@typescript @rust
Feature: Match tile group swapping
    A move swaps two neighbouring tiles. It only counts when the swap lines up at least "match size"
    tiles of one kind in a row or column; any other swap is rejected and changes nothing.
    Tiles are letters, one per kind ("A" is the first kind). Cells are written "x,y" from the top left.

    Background:
        Given the incoming tiles are "EF"
        And the board
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |

    Scenario: a swap that lines up three tiles clears them and the tiles above fall
        When I swap 2,4 with 3,4
        Then the swap should be "accepted"
        And the events should be "swap, clear, drop"
        And the board should be
            | E | F | E | D | B |
            | A | B | C | B | C |
            | B | C | D | C | D |
            | C | D | B | D | A |
            | D | B | C | B | C |
        And the score should be 30
        And the moves left should be "29"

    Scenario: the incoming tiles enter in order and new ones queue up behind them
        When I swap 2,4 with 3,4
        Then a new tile should drop from 0,-1 to 0,0
        And a tile should drop from 0,3 to 0,4
        And the incoming tiles from the "top" should be "FEFFE"

    Scenario: a swap that lines nothing up is rejected
        When I swap 0,0 with 1,0
        Then the swap should be "rejected"
        And the events should be "reject"
        And the board should be
            | A | B | C | D | B |
            | B | C | D | B | C |
            | C | D | B | C | D |
            | D | B | C | D | A |
            | A | A | B | A | C |
        And the score should be 0
        And the moves left should be "30"

    Scenario Outline: only neighbouring tiles inside the board can swap
        When I swap <from> with <to>
        Then the swap should be "rejected"

        Examples:
            | from | to  |
            | 0,0  | 2,0 |
            | 0,0  | 1,1 |
            | 4,4  | 5,4 |
            | 0,0  | 0,0 |
