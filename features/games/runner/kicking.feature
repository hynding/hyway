@typescript @rust
Feature: Runner kicking
    Left kicks. A brute chases the player from behind; a kick defeats it once it is within reach.

    Background:
        Given the options
            | base spawn gap | 100000 |
            | level distance | 100000 |
        And a new game
        And the game has started

    Scenario: a brute catches the player from behind
        Given a brute at -200
        When the game ticks 90 times
        Then the status should be "lost"
        And the death cause should be "brute"

    Scenario: a kick defeats a brute within reach
        Given a brute at -200
        And the game has ticked 60 times
        When I press "kick"
        And the game ticks 30 times
        Then the brute should be defeated
        And the status should be "playing"

    Scenario: a kick before the brute is within reach misses
        Given a brute at -200
        When I press "kick"
        And the game ticks 90 times
        Then the status should be "lost"
