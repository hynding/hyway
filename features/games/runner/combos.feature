@typescript @rust
Feature: Runner combos
    Actions combine: an attack runs while jumping or sliding, so mixed obstacles are handled together.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: jump and shoot clear a hurdle and a drone
        Given a hurdle at 700
        And a drone at 1100
        When I press "jump,shoot"
        And the game ticks 60 times
        Then the status should be "playing"
        And the drone should be defeated

    Scenario: slide and kick clear a beam and a brute
        Given a beam at 1700
        And a brute at -200
        And the game has ticked 62 times
        When I press "slide,kick"
        And the game ticks 40 times
        Then the status should be "playing"
        And the brute should be defeated
