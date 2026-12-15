@typescript @rust
Feature: Match tile group sides
    New tiles come in from one or more sides of the board ("top" by default). Each cell belongs to the
    nearest configured side, with ties going to the first of top, bottom, left and right. Tiles drift
    away from their side toward the cells' far border, and new tiles enter from that side.

    Scenario: with top and bottom, each half belongs to its nearer edge
        Given the options
            | width  | 4          |
            | height | 4          |
            | sides  | top,bottom |
        When I start a new game with seed 1
        Then the cell sides should be
            | top    | top    | top    | top    |
            | top    | top    | top    | top    |
            | bottom | bottom | bottom | bottom |
            | bottom | bottom | bottom | bottom |
        And there should be 8 incoming tiles

    Scenario: with a horizontal and a vertical side, the cells split along a staircase
        Given the options
            | width  | 4        |
            | height | 4        |
            | sides  | left,top |
        When I start a new game with seed 1
        Then the cell sides should be
            | top  | top  | top  | top |
            | left | top  | top  | top |
            | left | left | top  | top |
            | left | left | left | top |
        And there should be 7 incoming tiles

    Scenario: with all four sides, ties go to top, then bottom, then left
        Given the options
            | width  | 4                     |
            | height | 4                     |
            | sides  | top,bottom,left,right |
        When I start a new game with seed 1
        Then the cell sides should be
            | top    | top    | top    | top    |
            | left   | top    | top    | right  |
            | left   | bottom | bottom | right  |
            | bottom | bottom | bottom | bottom |
        And there should be 12 incoming tiles

    Scenario: tiles from the bottom rise and new tiles enter at the bottom
        Given the options
            | sides | bottom |
        And the incoming tiles are "EF"
        And the board
            | A | A | B | A | C |
            | D | B | C | D | A |
            | C | D | B | C | D |
            | B | C | D | B | C |
            | A | B | C | D | B |
        When I swap 2,0 with 3,0
        Then the board should be
            | D | B | C | B | C |
            | C | D | B | D | A |
            | B | C | D | C | D |
            | A | B | C | B | C |
            | E | F | E | D | B |
        And a new tile should drop from 0,5 to 0,4

    Scenario: tiles from the left drift right and new tiles enter at the left
        Given the options
            | sides | left |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D | A |
            | B | C | D | B | A |
            | C | D | B | C | B |
            | D | B | C | D | A |
            | B | C | D | A | C |
        When I swap 4,2 with 4,3
        Then the board should be
            | E | A | B | C | D |
            | F | B | C | D | B |
            | E | C | D | B | C |
            | D | B | C | D | B |
            | B | C | D | A | C |
        And a new tile should drop from -1,0 to 0,0

    Scenario: tiles from the right drift left and new tiles enter at the right
        Given the options
            | sides | right |
        And the incoming tiles are "EF"
        And the board
            | A | D | C | B | A |
            | A | B | D | C | B |
            | B | C | B | D | C |
            | A | D | C | B | D |
            | C | A | D | C | B |
        When I swap 0,2 with 0,3
        Then the board should be
            | D | C | B | A | E |
            | B | D | C | B | F |
            | C | B | D | C | E |
            | B | D | C | B | D |
            | C | A | D | C | B |
        And a new tile should drop from 5,0 to 4,0

    Scenario: with top and bottom, tiles in the bottom half rise toward the middle
        Given the options
            | width  | 4          |
            | height | 4          |
            | sides  | top,bottom |
        And the incoming tiles are "EF"
        And the board
            | A | B | C | D |
            | B | C | D | B |
            | A | A | B | A |
            | C | D | A | C |
        When I swap 2,2 with 3,2
        Then the board should be
            | A | B | C | D |
            | B | C | D | B |
            | C | D | A | B |
            | E | F | E | C |
        And a tile should drop from 0,3 to 0,2
        And a new tile should drop from 0,4 to 0,3
        And the incoming tiles from the "bottom" should be "EFEF"
