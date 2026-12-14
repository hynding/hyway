@typescript @rust
Feature: Snake steering
    Turns are queued and applied one per tick, so quick key presses are not lost.
    A turn back onto the snake, a repeat, or a turn past the input buffer is ignored.

    Background:
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the food is at 0,0

    Scenario: turning back onto the snake is ignored
        Given the game has started
        When I turn "left"
        Then no turn should be queued

    Scenario: turns are buffered up to the input buffer
        Given the game has started
        When I turn "up,left,down"
        Then the queued turns should be "up,left"

    Scenario: one queued turn is applied per tick
        Given the game has started
        And I have turned "up,left"
        When the game ticks
        Then the direction should be "up"
        And the queued turns should be "left"

    Scenario: turning before the game starts starts it
        When I turn "up"
        Then the status should be "playing"
