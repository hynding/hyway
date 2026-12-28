@typescript @rust
Feature: Runner status
    The game waits until the first action, pauses on request and scores distance plus defeated
    obstacles.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game

    Scenario: a new game waits for the first action
        When the game ticks 10 times
        Then the status should be "ready"
        And the distance should be 0

    Scenario: an action starts the game
        When I press "jump"
        Then the status should be "playing"
        And the events should be "jump"

    Scenario: a paused game does not advance
        Given the game has started
        And the game is paused
        When the game ticks 10 times
        Then the distance should be 0
        And there should be no events

    Scenario: pausing a paused game resumes it
        Given the game has started
        And the game is paused
        When I toggle pause
        Then the status should be "playing"

    Scenario: the score counts distance and defeated obstacles
        Given the game has started
        And a "drone" at 900
        When I press "shoot"
        And the game ticks 20 times
        Then the distance should be 300
        And the score should be 80

    Scenario: a lost game only counts ticks since the hit, for the death animation
        Given the game has started
        And a "hurdle" at 560
        And the game has ticked 1 times
        When the game ticks 30 times
        Then the death ticks should be 30
        And the distance should be 15
        And there should be no events

    Scenario: a lost game ignores actions
        Given the game has started
        And a "hurdle" at 560
        When the game ticks
        Then the status should be "lost"
        When I press "jump"
        Then the status should be "lost"
        And there should be no events
