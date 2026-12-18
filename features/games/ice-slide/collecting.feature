@typescript @rust
Feature: Ice slide collecting
    The piece collects every gem it slides over or stops on. Gems never stop the piece.
    Collecting the last gem wins the level; a won level takes no more slides.

    Scenario: the piece collects the gems it slides over
        Given the board
            | @ | * | . | * |
            | . | . | . | . |
            | * | . | . | . |
            | . | . | . | . |
        When I slide "right"
        Then the board should be
            | . | . | . | @ |
            | . | . | . | . |
            | * | . | . | . |
            | . | . | . | . |
        And the gems left should be 1
        And the events should be "slide,collect,collect"
        And the status should be "playing"

    Scenario: collecting the last gem wins
        Given the board
            | @ | . | . | . |
            | . | . | . | . |
            | * | . | . | . |
            | . | . | . | . |
        When I slide "down"
        Then the gems left should be 0
        And the events should be "slide,collect,win"
        And the status should be "won"

    Scenario: a won level takes no more slides
        Given the board
            | @ | * | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        And I slide "down"
        Then nothing should have moved
        And the moves should be 1

    Scenario: restarting puts the piece and the gems back
        Given the board
            | @ | * | . | . |
            | . | . | . | * |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "right"
        And I restart the level
        Then the board should be
            | @ | * | . | . |
            | . | . | . | * |
            | . | . | . | . |
            | . | . | . | . |
        And the moves should be 0
        And the status should be "playing"
