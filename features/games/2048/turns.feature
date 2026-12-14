@typescript @rust
Feature: 2048 turns
    A turn is a slide followed by one new tile, but only when the slide changed the board.

    Scenario: a turn that changes nothing adds no tile
        Given the board
            | 2 | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I move "left" with seed 1
        Then nothing should have moved
        And the board should have 1 tile

    Scenario: a turn that changes the board adds one tile
        Given the board
            | . | . | . | 2 |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I move "left" with seed 3
        Then the board should have changed
        And the events should include "spawn"
        And the board should have 2 tiles
