@typescript @rust
Feature: Snake eating
    Eating food grows the snake, scores points, places new food and speeds the game up.

    Background:
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the game has started
        And the food is at 6,4

    Scenario: eating grows the snake and scores
        When the game ticks
        Then the snake should be at "6,4 5,4 4,4 3,4"
        And the score should be 10
        And the events should include "eat"

    Scenario: new food is placed off the snake
        When the game ticks
        Then the events should include "spawn food"
        And the food should not be on the snake

    Scenario: eating shortens the tick interval
        Given the tick interval is 140 ms
        When the game ticks
        Then the tick interval should be 136 ms
