@typescript @rust
Feature: Ice slide sliding
    The piece slides over the ice until a rock or the edge of the board stops it.
    A slide that cannot move the piece does nothing and costs no move.
    Boards use "@" for the piece, "#" for a rock, "*" for a gem and "." for ice.

    Scenario: the piece slides until the edge stops it
        Given the board
            | @ | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        Then the board should be
            | . | . | . | @ |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        And the moves should be 1
        And the events should be "slide"

    Scenario: a rock stops the piece on the cell before it
        Given the board
            | . | . | . | . |
            | @ | . | . | # |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        Then the board should be
            | . | . | . | . |
            | . | . | @ | # |
            | . | . | . | . |
            | . | . | . | . |

    Scenario Outline: the piece slides in every direction
        Given the board
            | . | . | . | . |
            | . | . | . | . |
            | . | . | @ | . |
            | . | # | . | . |
        When I slide "<direction>"
        Then the piece should be at <x>,<y>

        Examples:
            | direction | x | y |
            | up        | 2 | 0 |
            | down      | 2 | 3 |
            | left      | 0 | 2 |
            | right     | 3 | 2 |

    Scenario: a blocked slide does nothing
        Given the board
            | . | . | . | . |
            | . | # | @ | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "left"
        Then nothing should have moved
        And the moves should be 0
        And the events should be ""

    Scenario: the piece cannot slide off the board
        Given the board
            | @ | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "up"
        Then nothing should have moved

    Scenario: a board needs exactly one piece
        Then this board should fail with "the board must have one piece"
            | @ | . | . | @ |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
