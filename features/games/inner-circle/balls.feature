@typescript @rust
Feature: Inner circle balls
    The balls to dodge. A new one stands still for a moment, then heads for where the player was when it
    came in, and from there on bounces off the wall and the other balls without ever slowing down.

    Background:
        Given the options
            | starting balls | 0 |
        And a new game
        And the spot is at "500,100"

    Scenario: a ball goes straight on
        Given a ball at "200,500" moving "3,4"
        When I head to "500,500"
        And the game ticks 2 times
        Then ball 0 should be about at "206,508"

    Scenario: a ball bounces off the wall
        Given a ball at "500,969" moving "0,5"
        When I head to "500,500"
        And the game ticks
        Then ball 0 should be about at "500,972"
        When the game ticks
        Then ball 0 should be about at "500,967"

    Scenario: two balls bounce off one another
        Given a ball at "200,200" moving "5,0"
        And a ball at "260,200" moving "-5,0"
        When I head to "500,500"
        And the game ticks
        Then ball 0 should be about at "205,200"
        And ball 1 should be about at "255,200"
        When the game ticks
        Then ball 0 should be about at "200,200"
        And ball 1 should be about at "260,200"

    Scenario: a new ball stands still for a second, and then heads for the player
        Given the options
            | starting balls | 1 |
        And a new game
        When I head to "500,500"
        And the game ticks 60 times
        Then the status should be "playing"
        When the game ticks 200 times
        Then the status should be "lost"

    Scenario: a crowded arena keeps everything in
        Given the options
            | starting balls | 10 |
        And a new game
        When I head to "30,500"
        And the game ticks 300 times
        Then everything should be in the arena
