@typescript @rust
Feature: Inner circle steering
    The player goes the way it is steered for as long as it is, or to the place it was sent to. It
    gathers speed and slows down over a few ticks, and never leaves the arena.

    Background:
        Given the options
            | starting balls | 0 |
        And a new game

    Scenario: steering starts the game and moves the player faster and faster
        When I steer "1,0"
        Then the status should be "playing"
        When the game ticks
        Then the player should be about at 500.8,500
        When the game ticks
        Then the player should be about at 502.4,500

    Scenario: letting go before the game has started does not start it
        When I steer "0,0"
        Then the status should be "ready"

    Scenario: a player that is no longer steered slows down and stops
        When I steer "1,0"
        And the game ticks 2 times
        And I steer "0,0"
        And the game ticks 10 times
        Then the player should be about at 503.2,500

    Scenario: steering aslant is no faster than steering straight
        When I steer "1,1"
        And the game ticks
        Then the player should be about at 500.566,500.566

    Scenario: the player goes where it was sent and stays there
        When I head to "600,420"
        Then the status should be "playing"
        When the game ticks 120 times
        Then the player should be about at 600,420

    Scenario: steering forgets where the player was sent
        When I head to "100,500"
        And I steer "1,0"
        And the game ticks
        Then the player should be about at 500.8,500

    Scenario: the wall holds the player back
        When I steer "0,-1"
        And the game ticks 120 times
        Then the player should be about at 500,30

    Scenario: a player sent out of the arena goes no further than its wall
        When I head to "1000,500"
        And the game ticks 120 times
        Then the player should be about at 970,500
