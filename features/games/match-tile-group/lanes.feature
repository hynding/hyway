@typescript @rust
Feature: Match tile group lanes
    New tiles come in from one or more sides of the board ("top" by default). Each cell belongs to
    the nearest of those sides, with ties going to the first of top, bottom, left and right. Tiles
    drift away from their side toward the cells' far border, and new tiles enter from that side.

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
