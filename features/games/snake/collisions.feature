@typescript @rust
Feature: Snake collisions
    The snake dies when it hits a wall (unless the board wraps) or its own body.
    It wins when it fills the board.

    Scenario: hitting a wall loses
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the game has started
        And the food is at 0,0
        When the game ticks 3 times
        Then the status should be "lost"
        And the death reason should be "wall"
        And the events should be "die"

    Scenario: a wrapping board has no walls
        Given the options
            | width  | 8    |
            | height | 8    |
            | wrap   | true |
        And a new game with seed 1
        And the game has started
        And the food is at 0,0
        When the game ticks 3 times
        Then the status should be "playing"
        And the snake should be at "0,4 7,4 6,4"

    Scenario: the head may enter the cell the tail is leaving
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the game has started
        And the snake is at "3,3 3,4 4,4 4,3"
        And the food is at 0,0
        When the game ticks
        Then the status should be "playing"

    Scenario: hitting its own body loses
        Given the options
            | width  | 8 |
            | height | 8 |
        And a new game with seed 1
        And the game has started
        And the snake is at "3,3 3,4 4,4 4,3 5,3"
        And the food is at 0,0
        When the game ticks
        Then the status should be "lost"
        And the death reason should be "self"

    Scenario: filling the board wins
        Given the options
            | width          | 4 |
            | height         | 1 |
            | initial length | 3 |
        And a new game with seed 1
        And the game has started
        And the snake is at "2,0 1,0 0,0"
        And the food is at 3,0
        When the game ticks
        Then the status should be "won"
        And the events should be "move,eat,win"
