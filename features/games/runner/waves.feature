@typescript @rust
Feature: Runner waves
    Waves of obstacles, each a mix of actions to chain in quick succession. Bigger waves unlock as
    the game goes on.

    Background:
        Given the options
            | base spawn gap | 300 |
            | min spawn gap  | 300 |
            | max wave size  | 1   |
        And a new game
        And the game has started

    Scenario: a wave spawns once the distance reaches the spawn gap
        When the game ticks 19 times
        Then the number of obstacles should be 0
        When the game ticks
        Then the number of obstacles should be 1
        And the events should include "spawn"

    Scenario: the next wave waits for another spawn gap
        When the game ticks 39 times
        Then the number of obstacles should be 1
        When the game ticks
        Then the number of obstacles should be 2
