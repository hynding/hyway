@typescript @rust
Feature: Match tile group new game
    A new game deals a full board with no lines already made and at least one swap that makes one,
    and queues one incoming tile at each lane of each side. The options are checked first.

    Scenario Outline: a new board is ready to play
        Given the options
            | width      | <width>  |
            | height     | <height> |
            | match size | <match>  |
            | tile kinds | <kinds>  |
            | sides      | <sides>  |
        When I start a new game with seed <seed>
        Then the board should be <width> by <height>
        And the board should have no matches
        And a swap should be possible
        And the status should be "playing"

        Examples:
            | width | height | match | kinds | sides                 | seed |
            | 8     | 8      | 3     | 6     | top                   | 0    |
            | 8     | 8      | 3     | 6     | top                   | 1    |
            | 8     | 8      | 3     | 3     | top                   | 2    |
            | 7     | 9      | 4     | 5     | left,right            | 3    |
            | 10    | 6      | 5     | 4     | top,bottom,left,right | 4    |
            | 3     | 3      | 3     | 3     | bottom                | 5    |

    Scenario: the defaults are an 8 by 8 board, matches of 3, tiles from the top and 30 moves
        When I start a new game with seed 7
        Then the board should be 8 by 8
        And there should be 8 incoming tiles
        And the moves left should be "30"

    Scenario: a move limit of none never runs out
        Given the options
            | move limit | none |
        When I start a new game with seed 7
        Then the moves left should be "unlimited"

    Scenario Outline: invalid options are rejected
        Given the options
            | <option> | <value> |
        Then a new game should fail with "<message>"

        Examples:
            | option     | value   | message                             |
            | width      | 2       | width must be between 3 and 16      |
            | height     | 17      | height must be between 3 and 16     |
            | match size | 2       | match size must be between 3 and 6  |
            | match size | 7       | match size must be between 3 and 6  |
            | tile kinds | 2       | tile kinds must be between 3 and 8  |
            | tile kinds | 9       | tile kinds must be between 3 and 8  |
            | sides      | top,top | sides must not repeat               |
            | move limit | 0       | move limit must be at least 1       |

    Scenario: the match size must fit on the board
        Given the options
            | width      | 4 |
            | height     | 4 |
            | match size | 5 |
        Then a new game should fail with "match size must fit on the board"
