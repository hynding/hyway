@typescript @rust
Feature: Runner shooting
    Right shoots. A shot defeats the first drone it touches. One attack runs at a time.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: running into a drone loses
        Given a drone at 900
        When the game ticks 40 times
        Then the status should be "lost"
        And the death cause should be "drone"

    Scenario: a shot defeats a drone
        Given a drone at 900
        When I press "shoot"
        And the game ticks 10 times
        Then the drone should be defeated
        And the events should include "defeat"
        When the game ticks 40 times
        Then the status should be "playing"

    Scenario: a shot from a slide passes under a drone
        Given a drone at 900
        When I press "slide,shoot"
        And the game ticks 40 times
        Then the status should be "lost"

    Scenario: a second shot waits for the first to finish
        Given the options
            | base spawn gap      | 100000 |
            | level distance      | 100000 |
            | action buffer ticks | 20     |
        And a new game
        And the game has started
        When I press "shoot,shoot"
        Then there should be 1 shot
        When the game ticks 12 times
        Then there should be 1 shot
        When the game ticks
        Then there should be 2 shots
