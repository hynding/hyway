@typescript @rust
Feature: 2048 sliding
    Sliding pushes every tile toward one edge. Equal neighbours merge once per slide,
    starting from the edge the tiles move toward. Sliding never adds a tile.

    Scenario: sliding merges each pair once
        Given the board
            | 2 | 2 | 2 | 2 |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "left"
        Then the board should be
            | 4 | 4 | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        And the score gained should be 8

    Scenario: the tiles nearest the edge merge first
        Given the board
            | 2 | 2 | 2 | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        Then the board should be
            | . | . | 2 | 4 |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |

    Scenario: sliding works along columns
        Given the board
            | 2 | . | . | . |
            | 2 | . | . | . |
            | 4 | . | . | . |
            | . | . | . | . |
        When I slide "down"
        Then the board should be
            | . | . | . | . |
            | . | . | . | . |
            | 4 | . | . | . |
            | 4 | . | . | . |

    Scenario: sliding up packs tiles against the top edge
        Given the board
            | . | . | . | . |
            | . | 2 | . | . |
            | . | . | . | . |
            | . | 2 | . | 8 |
        When I slide "up"
        Then the board should be
            | . | 4 | . | 8 |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        And the score gained should be 4

    Scenario: a merge moves both tiles into the cell, then merges them
        Given the board
            | 2 | 2 | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "left"
        Then the events should be "move,move,merge"
