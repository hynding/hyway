@typescript @rust
Feature: Match tile group refilling
    Cleared cells are filled lane by lane: the tiles that are left pack away from the lane's side,
    the lane's incoming tile goes deepest into the gap, and a fresh random tile queues behind each
    one that enters.

    Scenario: tiles from the bottom rise and new tiles enter at the bottom
        Given the options
            | sides | bottom |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 0 | 1 | 0 | 2 |
            | 3 | 1 | 2 | 3 | 0 |
            | 2 | 3 | 1 | 2 | 3 |
            | 1 | 2 | 3 | 1 | 2 |
            | 0 | 1 | 2 | 3 | 1 |
        When I swap "2,0" with "3,0"
        Then the board should be
            | 3 | 1 | 2 | 1 | 2 |
            | 2 | 3 | 1 | 3 | 0 |
            | 1 | 2 | 3 | 2 | 3 |
            | 0 | 1 | 2 | 1 | 2 |
            | 4 | 5 | 4 | 3 | 1 |
        And a new tile should drop from "0,5" to "0,4"

    Scenario: tiles from the left drift right and new tiles enter at the left
        Given the options
            | sides | left |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 | 0 |
            | 1 | 2 | 3 | 1 | 0 |
            | 2 | 3 | 1 | 2 | 1 |
            | 3 | 1 | 2 | 3 | 0 |
            | 1 | 2 | 3 | 0 | 2 |
        When I swap "4,2" with "4,3"
        Then the board should be
            | 4 | 0 | 1 | 2 | 3 |
            | 5 | 1 | 2 | 3 | 1 |
            | 4 | 2 | 3 | 1 | 2 |
            | 3 | 1 | 2 | 3 | 1 |
            | 1 | 2 | 3 | 0 | 2 |
        And a new tile should drop from "-1,0" to "0,0"

    Scenario: tiles from the right drift left and new tiles enter at the right
        Given the options
            | sides | right |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 3 | 2 | 1 | 0 |
            | 0 | 1 | 3 | 2 | 1 |
            | 1 | 2 | 1 | 3 | 2 |
            | 0 | 3 | 2 | 1 | 3 |
            | 2 | 0 | 3 | 2 | 1 |
        When I swap "0,2" with "0,3"
        Then the board should be
            | 3 | 2 | 1 | 0 | 4 |
            | 1 | 3 | 2 | 1 | 5 |
            | 2 | 1 | 3 | 2 | 4 |
            | 1 | 3 | 2 | 1 | 3 |
            | 2 | 0 | 3 | 2 | 1 |
        And a new tile should drop from "5,0" to "4,0"

    Scenario: with top and bottom, tiles in the bottom half rise toward the middle
        Given the options
            | width  | 4          |
            | height | 4          |
            | sides  | top,bottom |
        And the incoming tiles are "4,5"
        And the board
            | 0 | 1 | 2 | 3 |
            | 1 | 2 | 3 | 1 |
            | 0 | 0 | 1 | 0 |
            | 2 | 3 | 0 | 2 |
        When I swap "2,2" with "3,2"
        Then the board should be
            | 0 | 1 | 2 | 3 |
            | 1 | 2 | 3 | 1 |
            | 2 | 3 | 0 | 1 |
            | 4 | 5 | 4 | 2 |
        And a tile should drop from "0,3" to "0,2"
        And a new tile should drop from "0,4" to "0,3"
        And the incoming tiles from the "bottom" should be "4,5,4,5"
