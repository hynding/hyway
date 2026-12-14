@typescript @rust
Feature: Snake movement
    The snake moves one cell per tick, head first, and only while the game is playing.

    Background:
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the food is at 0,0

    Scenario: a new game puts the snake in the middle, heading right
        Then the snake should be at "5,4 4,4 3,4"
        And the direction should be "right"
        And the status should be "ready"

    Scenario: the snake moves forward one cell per tick
        Given the game has started
        When the game ticks
        Then the snake should be at "6,4 5,4 4,4"
        And the events should be "move"

    Scenario: a game that has not started does not move
        When the game ticks
        Then the snake should be at "5,4 4,4 3,4"
        And there should be no events

    Scenario: a paused game does not move
        Given the game has started
        And the game is paused
        When the game ticks
        Then the snake should be at "5,4 4,4 3,4"
        And there should be no events

    Scenario: pausing a paused game resumes it
        Given the game has started
        And the game is paused
        When I toggle pause
        Then the status should be "playing"
