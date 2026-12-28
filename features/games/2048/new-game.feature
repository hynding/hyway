@typescript @rust
Feature: 2048 new game
    A new game places its start tiles at random. The options decide how many.

    Scenario: a new game starts with two tiles
        When I start a new game with seed 7
        Then the board should have 2 tiles

    Scenario: the same seed gives the same board
        When I start two new games with seed 42
        Then both boards should be the same

    Scenario: extra start tiles are added to the start tiles
        Given the options
            | start tiles       | 3 |
            | extra start tiles | 2 |
        When I start a new game with seed 1
        Then the board should have 5 tiles

    Scenario Outline: random extra start tiles add between none and all of them
        Given the options
            | extra start tiles  | 3    |
            | random start tiles | true |
        When I start a new game with seed <seed>
        Then the board should have between 2 and 5 tiles

        Examples:
            | seed |
            | 0    |
            | 1    |
            | 2    |
            | 3    |
            | 4    |
            | 5    |

    Scenario: playing again starts over and keeps the best score
        Given the board
            | 2 | 2 | . | . |
            | . | . | . | . |
            | . | . | . | . |
            | . | . | . | . |
        When I slide "left"
        And I play again with seed 1
        Then the board should have 2 tiles
        And the score should be 0
        And the best score should be 4
        And the status should be "playing"
